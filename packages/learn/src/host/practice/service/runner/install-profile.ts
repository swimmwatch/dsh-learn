import type { Readable } from 'node:stream'

import { pinnedDownloadError } from './change-coordinator.ts'
import { changeRoutes } from './change-routes.ts'
import { launchDocker, runDockerCheckCommand } from './docker-check-adapter.ts'
import { startRunnerServer } from './local-server.ts'
import { profileInstallation, type Pull } from './profile-state.ts'
import { ownedCheckScope } from './remove-profile.ts'
import { confirmRecovery, restoreRunnerState } from './restore-runner-state.ts'
type Options = Pick<Parameters<typeof profileInstallation>[0], 'host' | 'serverVersion'> & {
  installationId: string
  // The caller must own this stable private home for the entire process lifetime.
  exclusivePrivateHome?: string
}
type Launch = Parameters<typeof ownedCheckScope>[2]
type Docker = { command?: typeof runDockerCheckCommand; launch?: Launch }
const LIMIT = 1024
const disconnected =
  /^failed to connect to the docker API at [^;\r\n]+; check if the path is correct and if the daemon is running: [^\r\n]+$/u
const storageFull =
  /^failed to copy: write \/[^:\r\n]+\/ingest\/[a-f0-9]{64}\/data: no space left on device$/u
const pullWith =
  (launch: Launch): Pull =>
  async ({ architecture, image }, signal) => {
    signal.throwIfAborted()
    const child = launch(['image', 'pull', `--platform=linux/${architecture}`, image], signal)
    const out: { raw: string | null } = { raw: '' }
    // Error or truncation invalidates the diagnostic, but the operation still waits for close.
    child.on('error', () => (out.raw = null))
    const exit = new Promise<unknown>((resolve) => child.once('close', resolve))
    child.stdout.resume()
    child.stderr.on('data', (chunk: Buffer) => {
      if (out.raw !== null) out.raw += chunk.subarray(0, LIMIT - out.raw.length).toString('latin1')
    })
    const code = await exit
    if (code === 0) return
    const exited = !signal.aborted && typeof code === 'number' && code > 0
    const line = exited && out.raw !== null && out.raw.length < LIMIT ? out.raw.trimEnd() : ''
    if (disconnected.test(line)) throw pinnedDownloadError('docker-unavailable')
    const daemon = line.replace(/^Error response from daemon: /u, '')
    const ref = `docker.io/${image}`
    if (daemon === `failed to resolve reference "${ref}": ${ref}: not found`)
      throw pinnedDownloadError('pinned-digest-not-found')
    if (storageFull.test(daemon)) throw pinnedDownloadError('no-space')
    throw new Error('Pinned image pull failed')
  }
export const startProfileRunnerServer = async (
  home: string,
  handoff: Readable,
  { installationId, exclusivePrivateHome, ...options }: Options,
  { command = runDockerCheckCommand, launch = launchDocker }: Docker = {},
) => {
  const recovery = await restoreRunnerState(exclusivePrivateHome, installationId)
  const { runner, reconcile } = ownedCheckScope(installationId, command, launch, recovery)
  const settled = !recovery || (await reconcile())
  const callDocker = (_file: string, args: string[]) => command(args)
  const admitted = () => settled && !recovery?.blocked()
  const config = { ...options, callDocker, recovery, admitted }
  const install = profileInstallation(config, runner, pullWith(launch))
  const route = changeRoutes(install.changes)
  const handle: typeof route = (request) =>
    confirmRecovery(recovery, () => {
      const kind = request.operation === 'putChange' && request.body.kind
      return kind === 'install-profile' || kind === 'verify'
        ? install.admitProfileChange(() => route(request))
        : route(request)
    })
  return startRunnerServer(home, handoff, () => confirmRecovery(recovery, install.status), handle)
}
