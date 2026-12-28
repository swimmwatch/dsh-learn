import { isAbsolute } from 'node:path'
import { setTimeout as sleep } from 'node:timers/promises'

import { privateDirectories } from './processing-process-environment.ts'
import {
  canLaunch,
  type ContainerQualification,
  PROCESS_LOOPBACK,
  type ProcessBind,
  type ProcessEndpoint,
  type ProcessLaunch,
  processLaunch,
  type ProcessRoute,
} from './processing-process-launch.ts'
import {
  isIllegalInstruction,
  matchesLaunch,
  type ProcessExit,
  type ProcessIdentity,
  type ProcessObservation,
  type ProcessSlot,
  type ProcessStopMethod,
  retireProcess,
  sameProcess,
} from './processing-process-ownership.ts'

const IDLE_MS = 600_000
const START_MS = 30_000
const PORT_ATTEMPTS = 3
const POLL_MS = 50

export type OwnedProcessEndpoint = ProcessEndpoint & Readonly<{ isOwned(): Promise<boolean> }>
export type ProcessingProcessOptions = Readonly<{
  runtimeDirectory: string
  dataDirectory?: string
  route: ProcessRoute
  minimumFreeMemory: number
  startupMs?: number
  idleMs?: number
  disableQdrantTelemetry?: true
  prepare(bind: ProcessBind, signal: AbortSignal): Promise<readonly string[]>
  ready(
    target: OwnedProcessEndpoint,
    signal: AbortSignal,
  ): Promise<'ready' | 'loading' | 'foreign' | 'unavailable'>
}>

export type ProcessingProcessPort = Readonly<{
  platform: NodeJS.Platform
  systemRoot?: string
  // Resolve the canonical physical directory/volume, including aliases. All runners
  // sharing it must see the same exclusive slot in the authorized profile opening.
  lock(directory: string): Promise<ProcessSlot | undefined>
  preparePrivateDirectories(paths: ReturnType<typeof privateDirectories>): Promise<boolean>
  freeMemory(): Promise<number | undefined>
  choosePort(
    host: ProcessEndpoint['host'],
    excluded: ReadonlySet<number>,
    signal: AbortSignal,
  ): Promise<number | undefined>
  isPortFree(endpoint: ProcessEndpoint, signal: AbortSignal): Promise<boolean>
  qualifyContainer(
    route: Extract<ProcessRoute, { kind: 'container' }>,
  ): Promise<ContainerQualification | undefined>
  // Return not-started only with definite evidence no process opened the data directory.
  launch(
    command: ProcessLaunch,
  ): Promise<
    | Readonly<{ kind: 'started'; identity: ProcessIdentity }>
    | Readonly<{ kind: 'not-started'; exit?: ProcessExit; portTaken?: true }>
  >
  observe(identity: ProcessIdentity, signal?: AbortSignal): Promise<ProcessObservation>
  terminate(identity: ProcessIdentity, method: ProcessStopMethod): Promise<boolean>
}>

type FailureReason =
  'unavailable' | 'free-memory' | 'missing-processor-instructions' | 'ownership-unproven'
type Failed = Readonly<{ kind: 'failed'; reason: FailureReason }>
type Outcome<T> = Readonly<{ kind: 'ok'; value: T }> | Readonly<{ kind: 'cancelled' }> | Failed
type Candidate = Readonly<{ identity: ProcessIdentity; endpoint: ProcessEndpoint }>

class StartFailure extends Error {
  readonly reason: FailureReason

  constructor(reason: FailureReason) {
    super(reason)
    this.reason = reason
  }
}

const requireOwnership = (condition: boolean) => {
  if (!condition) throw new StartFailure('ownership-unproven')
}

/** Own the lifetime of an authorized installed part, not installation or its HTTP protocol. */
export class ProcessingProcess {
  #queue: Promise<unknown> = Promise.resolve()
  #epoch = new AbortController()
  #idle?: NodeJS.Timeout | undefined
  #slot?: ProcessSlot | undefined
  #candidate?: Candidate | undefined
  #ready = false
  readonly #options: ProcessingProcessOptions
  readonly #port: ProcessingProcessPort

  constructor(options: ProcessingProcessOptions, port: ProcessingProcessPort) {
    this.#options = options
    this.#port = port
  }

  /**
   * A lease keeps the process active, and its endpoint proof expires when the callback returns.
   * @param use Owned operation, only invoked after readiness. It must cooperate with cancellation.
   * @param signal Optional caller lifetime, independent of cleanup.
   * @returns The completed callback result or a sanitized failure.
   */
  withProcess<T>(
    use: (target: OwnedProcessEndpoint, signal: AbortSignal) => T | Promise<T>,
    signal?: AbortSignal,
  ): Promise<Outcome<T>> {
    const lease = new AbortController()
    const signals = [lease.signal, this.#epoch.signal]
    if (signal) signals.push(signal)
    const active = AbortSignal.any(signals)
    return this.#enqueue(async () => {
      clearTimeout(this.#idle)
      try {
        active.throwIfAborted()
        const candidate = await this.#ensureReady(active)
        active.throwIfAborted()
        const target = this.#guardedEndpoint(candidate, active)
        const value = await use(target, active)
        const listener = await this.#listener(candidate, active)
        active.throwIfAborted()
        if (listener !== 'owned') throw new StartFailure('unavailable')
        return { kind: 'ok', value }
      } catch (error) {
        if (active.aborted) return { kind: 'cancelled' }
        const reason = error instanceof StartFailure ? error.reason : 'unavailable'
        return { kind: 'failed', reason }
      } finally {
        lease.abort()
        if (this.#candidate) this.#armIdle()
      }
    })
  }

  /**
   * Stop cancels admitted work; the directory is not released unless exit is proved.
   * @returns Confirmed inactivity or refusal to retire without proof.
   */
  stop(): Promise<Outcome<undefined>> {
    this.#epoch.abort()
    this.#epoch = new AbortController()
    return this.#enqueue(async () => {
      clearTimeout(this.#idle)
      return this.#retireHeld()
    })
  }

  /**
   * Reopen may retire a recorded orphan but may not claim one from a live runner.
   * @returns Confirmed inactivity or refusal to retire without proof.
   */
  retireOrphan(): Promise<Outcome<undefined>> {
    return this.#enqueue(async () => {
      try {
        if (this.#candidate) return { kind: 'failed', reason: 'ownership-unproven' }
        await this.#acquireSlot()
        return await this.#retireHeld()
      } catch {
        return { kind: 'failed', reason: 'ownership-unproven' }
      }
    })
  }

  #enqueue<T>(action: () => Promise<T>): Promise<T> {
    // A rejection never bypasses an earlier start or cleanup.
    const run = this.#queue.then(action, action)
    this.#queue = run
    return run
  }

  #armIdle() {
    this.#idle = setTimeout(() => {
      void this.stop()
    }, this.#options.idleMs ?? IDLE_MS).unref()
  }

  /**
   * Never probe a listener using a stale command, lease or process handle.
   * @param candidate The original accepted launch, not merely a port number.
   * @param signal Reachability lifetime of this endpoint proof.
   * @returns The address and a live, cancellation-aware ownership check.
   */
  #guardedEndpoint(candidate: Candidate, signal: AbortSignal): OwnedProcessEndpoint {
    return {
      ...candidate.endpoint,
      isOwned: async () => {
        if (signal.aborted) return false
        try {
          const status = await this.#listener(candidate, signal)
          signal.throwIfAborted()
          return status === 'owned'
        } catch {
          return false
        }
      },
    }
  }

  /**
   * Reuse only the live authenticated candidate; otherwise retire it before a replacement.
   * @param signal Lease request lifetime.
   * @returns The confirmed candidate whose data slot remains held.
   */
  async #ensureReady(signal: AbortSignal): Promise<Candidate> {
    const current = this.#candidate
    if (current && this.#ready) {
      const state = await this.#listener(current, signal).catch((error: unknown) => {
        if (error instanceof StartFailure && error.reason === 'unavailable') return
        throw error
      })
      if (state === 'owned') return current
    }
    const deadline = AbortSignal.timeout(this.#options.startupMs ?? START_MS)
    const startup = AbortSignal.any([signal, deadline])
    await this.#acquireSlot()
    try {
      await this.#retireCurrent()
    } catch (error) {
      this.#releaseInactiveSlot()
      throw error
    }
    try {
      const candidate = await this.#start(startup)
      startup.throwIfAborted()
      this.#ready = true
      return candidate
    } catch (error) {
      const cleanup = await this.#retireHeld()
      if (cleanup.kind === 'failed') throw new StartFailure(cleanup.reason)
      throw error
    }
  }

  async #acquireSlot() {
    if (this.#slot) return this.#slot
    const directory = this.#options.dataDirectory ?? this.#options.runtimeDirectory
    requireOwnership(isAbsolute(directory))
    const slot = await this.#port.lock(directory)
    if (!slot) throw new StartFailure('ownership-unproven')
    this.#slot = slot
    return slot
  }

  async #retireHeld(): Promise<Outcome<undefined>> {
    try {
      await this.#retireCurrent()
      return { kind: 'ok', value: undefined }
    } catch {
      return { kind: 'failed', reason: 'ownership-unproven' }
    } finally {
      this.#releaseInactiveSlot()
    }
  }

  #releaseInactiveSlot() {
    // An in-memory launch proof stays available if its acknowledged record or stop failed.
    if (this.#candidate) return
    this.#slot?.release()
    this.#slot = undefined
  }

  async #retireCurrent(): Promise<void> {
    const slot = this.#slot
    if (!slot) return
    this.#ready = false
    const identity = this.#candidate?.identity ?? (await slot.read())
    if (identity === 'empty') return
    if (identity === 'unknown') throw new StartFailure('ownership-unproven')
    requireOwnership(await retireProcess(this.#port, identity))
    await slot.clear()
    this.#candidate = undefined
  }

  /**
   * Verify prerequisites before preparing credentials or opening an installed part.
   * @param signal Startup attempt lifetime.
   * @returns A ready candidate, or rejects without exposing child diagnostics.
   */
  async #start(signal: AbortSignal): Promise<Candidate> {
    const { route, runtimeDirectory, minimumFreeMemory } = this.#options
    const platform = this.#port.platform
    const systemRoot = platform === 'win32' ? this.#port.systemRoot : undefined
    const container =
      route.kind === 'container' && route.approved
        ? await this.#port.qualifyContainer(route)
        : undefined
    const allowed = canLaunch(route, platform, systemRoot, container)
    if (!isAbsolute(runtimeDirectory) || !allowed) throw new StartFailure('unavailable')
    await this.#checkMemory(minimumFreeMemory)
    const dirs = privateDirectories(runtimeDirectory)
    if (!(await this.#port.preparePrivateDirectories(dirs))) throw new StartFailure('unavailable')
    return this.#tryPorts(dirs, systemRoot, signal)
  }

  async #checkMemory(minimum: number) {
    const available = await this.#port.freeMemory()
    if (available === undefined || !Number.isFinite(available) || !Number.isFinite(minimum)) {
      throw new StartFailure('unavailable')
    }
    if (minimum < 0 || available < 0) throw new StartFailure('unavailable')
    if (available < minimum) throw new StartFailure('free-memory')
  }

  /**
   * Skip occupied ports before preparation, and again if a listener arrives during preparation.
   * @param dirs Already qualified private working, home and temporary directories.
   * @param systemRoot Closed Windows-only system path.
   * @param signal Startup attempt lifetime across all candidate ports.
   * @returns A candidate already proved ready by its protocol owner.
   */
  async #tryPorts(
    dirs: ReturnType<typeof privateDirectories>,
    systemRoot: string | undefined,
    signal: AbortSignal,
  ) {
    const excluded = new Set<number>()
    for (let attempt = 0; attempt < PORT_ATTEMPTS; attempt++) {
      signal.throwIfAborted()
      const port = await this.#port.choosePort(PROCESS_LOOPBACK, excluded, signal)
      if (!port || !Number.isInteger(port) || port < 1 || port > 65_535 || excluded.has(port))
        continue
      excluded.add(port)
      const endpoint = { host: PROCESS_LOOPBACK, port } as const
      if (!(await this.#port.isPortFree(endpoint, signal))) continue
      const candidate = await this.#attempt(endpoint, dirs, systemRoot, signal)
      if (candidate) return candidate
      await this.#retireCurrent()
    }
    throw new StartFailure('unavailable')
  }

  /**
   * Record an exclusive launch intent before dispatch and preserve uncertainty on failure.
   * @param endpoint The selected private host port.
   * @param dirs Already qualified private directories.
   * @param systemRoot Closed Windows-only system path.
   * @param signal Startup attempt lifetime.
   * @returns The authenticated candidate, or no candidate after a port collision.
   */
  async #attempt(
    endpoint: ProcessEndpoint,
    dirs: ReturnType<typeof privateDirectories>,
    systemRoot: string | undefined,
    signal: AbortSignal,
  ) {
    const { route, disableQdrantTelemetry } = this.#options
    const bind = route.kind === 'native' ? endpoint : { ...endpoint, host: '0.0.0.0' as const }
    const args = await this.#options.prepare(bind, signal)
    signal.throwIfAborted()
    if (!(await this.#port.isPortFree(endpoint, signal))) return
    const command = processLaunch(route, endpoint, args, dirs, systemRoot, disableQdrantTelemetry)
    const candidate = await this.#dispatch(command, signal)
    if (!candidate) return
    return this.#proveReady(candidate, signal)
  }

  async #dispatch(command: ProcessLaunch, signal: AbortSignal): Promise<Candidate | undefined> {
    const slot = await this.#acquireSlot()
    signal.throwIfAborted()
    await slot.begin()
    if (signal.aborted) {
      await slot.clear()
      signal.throwIfAborted()
    }
    const result = await this.#port.launch(command)
    if (result.kind === 'not-started') {
      await slot.clear()
      if (result.portTaken) return
      throw this.#exitFailure(result.exit)
    }
    requireOwnership(matchesLaunch(command, result.identity))
    const candidate = { identity: result.identity, endpoint: command.endpoint }
    this.#candidate = candidate
    await slot.save(result.identity)
    return candidate
  }

  #exitFailure(exit?: ProcessExit): StartFailure {
    const illegal = exit ? isIllegalInstruction(exit, this.#port.platform) : false
    return new StartFailure(illegal ? 'missing-processor-instructions' : 'unavailable')
  }

  async #listener(candidate: Candidate, signal: AbortSignal) {
    const observed = await this.#port.observe(candidate.identity, signal)
    if (observed === 'absent') throw new StartFailure('unavailable')
    if (observed === 'unknown') throw new StartFailure('ownership-unproven')
    requireOwnership(sameProcess(candidate.identity, observed.identity))
    if ('exit' in observed) throw this.#exitFailure(observed.exit)
    return observed.listener
  }

  async #waitForListener(candidate: Candidate, signal: AbortSignal) {
    let listener: 'owned' | 'pending' | 'foreign' = 'pending'
    while (listener === 'pending') {
      signal.throwIfAborted()
      listener = await this.#listener(candidate, signal)
      if (listener === 'pending') await sleep(POLL_MS, undefined, { signal })
    }
    signal.throwIfAborted()
    return listener
  }

  async #proveReady(candidate: Candidate, signal: AbortSignal): Promise<Candidate | undefined> {
    let listener = await this.#waitForListener(candidate, signal)
    const target = this.#guardedEndpoint(candidate, signal)
    while (listener === 'owned') {
      signal.throwIfAborted()
      const proof = await this.#options.ready(target, signal)
      signal.throwIfAborted()
      const finalListener = await this.#listener(candidate, signal)
      signal.throwIfAborted()
      if (proof === 'foreign' || finalListener === 'foreign') return
      if (proof === 'unavailable' || finalListener !== 'owned')
        throw new StartFailure('unavailable')
      if (proof === 'ready') return candidate
      // Only a vendor adapter's recognized loading reply permits another proof on this child.
      await sleep(POLL_MS, undefined, { signal })
      const observed = await this.#listener(candidate, signal)
      signal.throwIfAborted()
      if (observed === 'pending') throw new StartFailure('unavailable')
      listener = observed
    }
  }
}
