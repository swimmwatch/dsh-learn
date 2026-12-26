import { readDockerEngine } from './docker-engine.ts'
import { readEngineStatus } from './engine-status.ts'
import { type prove, trackProof } from './profile-proof.ts'
import type { RunnerRecovery } from './restore-runner-state.ts'
import type { RunnerProfile } from './status-contract.ts'

export const profileVerification = (
  options: Parameters<typeof readEngineStatus>[0] & { recovery?: RunnerRecovery },
) => {
  const { recovery } = options
  const discard = recovery && (() => void recovery.save(true))
  const {
    observe: track,
    generation,
    current,
    record,
  } = trackProof(recovery?.evidence().proof ?? null, discard)
  const usable = (proof: ReturnType<typeof current>) =>
    proof?.serverVersion === options.serverVersion ? proof : null
  const observe = (version: string | null, available: boolean) => {
    const seen = track(version, available)
    const proof = recovery ? recovery.evidence().proof : seen
    return seen && proof?.engineVersion === version ? usable(proof) : null
  }
  return {
    record,
    proveFor: async (
      engineVersion: string,
      renew: boolean,
      confirm: () => Promise<void>,
      run: () => ReturnType<typeof prove>,
    ) => {
      if (renew) {
        record(null)
        if (recovery) await recovery.save(true)
      }
      const previous = usable(current())
      if (previous && !renew) return previous
      const checks = await run()
      if (typeof checks === 'string') return checks
      await confirm()
      const verifiedAt = new Date().toISOString()
      const proof = { engineVersion, serverVersion: options.serverVersion, verifiedAt, checks }
      if (!recovery) record(proof)
      return proof
    },
    readEngine: async () => {
      const observed = await readDockerEngine(options.callDocker)
      observe(observed?.version ?? null, observed?.os === 'linux')
      return observed
    },
    status: async (change: () => string | null, profiles: Map<string, RunnerProfile>) => {
      const state = { readProof: observe, readActiveChangeId: change }
      const snapshot = await readEngineStatus({ ...options, ...state })
      const confirmed = recovery?.evidence().profiles ?? [...profiles.values()]
      return { ...snapshot, profiles: snapshot.isolationVerifiedAt ? confirmed : [] }
    },
    fence: (version: string, arch: unknown, signal: AbortSignal) => {
      const admitted = generation()
      return (now: Awaited<ReturnType<typeof readDockerEngine>>) => {
        signal.throwIfAborted()
        if (now?.version !== version || now.architecture !== arch || generation() !== admitted)
          throw new Error('Engine changed during profile proof')
      }
    },
  }
}
