import type { Readable } from 'node:stream'

import { changeRoutes } from './change-routes.ts'
import { launchDocker, pullPinnedImage, runDockerCheckCommand } from './docker-check-adapter.ts'
import { startRunnerServer } from './local-server.ts'
import { profileInstallation } from './profile-state.ts'
import { ownedCheckScope } from './remove-profile.ts'
import { confirmRecovery, restoreRunnerState } from './restore-runner-state.ts'
type Options = Pick<Parameters<typeof profileInstallation>[0], 'host' | 'serverVersion'> & {
  installationId: string
  // The caller must own this stable private home for the entire process lifetime.
  exclusivePrivateHome?: string
}
type Launch = Parameters<typeof ownedCheckScope>[2]
type Docker = { command?: typeof runDockerCheckCommand; launch?: Launch }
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
  const install = profileInstallation(config, runner, pullPinnedImage(launch))
  const route = changeRoutes(install.changes)
  const handle: typeof route = (request) =>
    confirmRecovery(recovery, () => {
      return request.operation === 'putChange'
        ? install.admitProfileChange(() => route(request))
        : route(request)
    })
  return startRunnerServer(home, handoff, () => confirmRecovery(recovery, install.status), handle)
}
