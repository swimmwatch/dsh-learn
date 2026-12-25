import { observeDockerCheck, runDockerCheckCommand } from './docker-check-adapter.ts'
import type { DockerReportDriver } from './docker-engine.ts'
import { OWNERSHIP_LABELS } from './owned-objects.ts'
const INSTALLATION = `${OWNERSHIP_LABELS.installation}=`
const RUN = `${OWNERSHIP_LABELS.run}=`
const LIST = ['container', 'ls', '--all', '--quiet', '--no-trunc']
const marks = (installationId: string, runId: string) => [
  INSTALLATION + installationId,
  RUN + runId,
]

const markedRun = (args: readonly string[], installationId: string) => {
  const [owner, run, extra] = args.filter((arg) => arg.startsWith('--label=dsh-learn.'))
  if (
    args[0] !== 'create' ||
    args[1] !== '--pull=never' ||
    !installationId ||
    extra !== undefined ||
    owner !== `--label=${INSTALLATION}${installationId}` ||
    !run?.startsWith(`--label=${RUN}`)
  )
    throw new Error('Invalid marked Docker create')
  const runId = run.slice(`--label=${RUN}`.length)
  if (!runId) throw new Error('Missing Docker check run mark')
  return runId
}

// Server-built arguments only. The pending fence is local to this instance, not persistent.
export const dockerCheckCreate = (
  installationId: string,
  command = runDockerCheckCommand,
): DockerReportDriver['create'] => {
  let pending: string | undefined
  let active = false
  const confirm = async (id: string, runId: string) => {
    const target = { kind: 'container', id, installationId, runId } as const
    const state = await observeDockerCheck(target, command)
    if (state?.status !== 'created') throw new Error('Unconfirmed created Docker check')
    return id
  }
  const lookup = async (runId: string) => {
    const filters = marks(installationId, runId).map((mark) => `--filter=label=${mark}`)
    const id = (await command([...LIST, ...filters])).trim()
    return id ? confirm(id, runId) : undefined
  }
  return async (args) => {
    const runId = markedRun(args, installationId)
    if (active || (pending !== undefined && pending !== runId))
      throw new Error('Unresolved Docker create')
    active = true
    try {
      let id: string | undefined
      if (pending === undefined) {
        if (await lookup(runId)) throw new Error('Docker check already exists')
        pending = runId
        id = await command([...args])
          .then((stdout) => confirm(stdout.trim(), runId))
          .catch(() => undefined)
      }
      // An empty list cannot rule out a create still being processed by the Engine.
      id ??= await lookup(runId)
      if (!id) throw new Error('Unresolved Docker create')
      pending = undefined
      return id
    } finally {
      active = false
    }
  }
}
