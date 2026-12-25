import type { Readable } from 'node:stream'

import { changeRoutes } from './change-routes.ts'
import { checkRunner } from './check-run.ts'
import { launchDocker, runDockerCheckCommand } from './docker-check-adapter.ts'
import { dockerCheckCleanup } from './docker-check-cleanup.ts'
import { dockerCheckCreate } from './docker-check-create.ts'
import { dockerCheckStart } from './docker-check-streams.ts'
import { startRunnerServer } from './local-server.ts'
import { profileInstallation, type Pull } from './profile-state.ts'

type Options = Pick<Parameters<typeof profileInstallation>[0], 'host' | 'serverVersion'> & {
  installationId: string
}
type Docker = {
  command?: typeof runDockerCheckCommand
  launch?: NonNullable<Parameters<typeof dockerCheckStart>[1]>
}

const pullWith =
  (launch: NonNullable<Docker['launch']>): Pull =>
  async (pin, signal) => {
    signal.throwIfAborted()
    const args = ['image', 'pull', `--platform=linux/${pin.architecture}`, pin.image]
    const child = launch(args, signal)
    // An abort emits an error before closing the process. Do not release the change early.
    child.on('error', () => undefined)
    const exit = new Promise<unknown>((resolve) => child.once('close', resolve))
    child.stdout.resume()
    child.stderr.resume()
    if ((await exit) !== 0) throw new Error('Pinned image pull failed')
  }

export const startProfileRunnerServer = (
  home: string,
  handoff: Readable,
  { installationId, ...options }: Options,
  { command = runDockerCheckCommand, launch = launchDocker }: Docker = {},
) => {
  const runner = checkRunner(
    {
      ...dockerCheckCleanup(installationId, command),
      create: dockerCheckCreate(installationId, command),
      startCheck: dockerCheckStart(command, launch),
    },
    installationId,
  )
  const callDocker = (_file: string, args: string[]) => command(args)
  const { status, admitInstall, changes } = profileInstallation(
    { ...options, callDocker },
    runner,
    pullWith(launch),
  )
  const route = changeRoutes(changes)
  return startRunnerServer(home, handoff, status, (request) => {
    if (request.operation !== 'putChange' || request.body.kind !== 'install-profile')
      return route(request)
    return admitInstall(() => route(request))
  })
}
