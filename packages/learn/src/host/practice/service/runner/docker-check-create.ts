import { observeDockerCheck, runDockerCheckCommand } from './docker-check-adapter.ts'
import { OWNERSHIP_LABELS } from './owned-objects.ts'
const INSTALLATION = `${OWNERSHIP_LABELS.installation}=`
const RUN = `${OWNERSHIP_LABELS.run}=`
const LIST = ['container', 'ls', '--all', '--quiet', '--no-trunc']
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
/**
 * One unresolved dispatch reserves creation for its own run until exact ownership is observed.
 * @param installationId Owner mark required in the launch and returned object.
 * @param command Local create and exact inspection operations.
 * @param dispatch Optional journal boundary for admitting a new create.
 * @returns A creator with an uncertainty fence available to cleanup.
 */
export const dockerCheckCreate = (
  installationId: string,
  command = runDockerCheckCommand,
  dispatch = (_runId: string, run: () => Promise<string>) => run(),
) => {
  let pending: string | undefined
  let active = false
  const confirm = async (id: string, runId: string) => {
    const target = { kind: 'container', id, installationId, runId } as const
    const state = await observeDockerCheck(target, command)
    if (state?.status !== 'created') throw new Error('Unconfirmed created Docker check')
    return id
  }
  const lookup = async (runId: string) => {
    const filters = [
      `--filter=label=${INSTALLATION}${installationId}`,
      `--filter=label=${RUN}${runId}`,
    ]
    const id = (await command([...LIST, ...filters])).trim()
    return id ? confirm(id, runId) : undefined
  }
  /**
   * Recover a possibly applied request by observation, never by submitting the same create again.
   * @param args Prepared create arguments carrying the stable installation and run marks.
   * @returns The ID of a confirmed owned container still in the created state.
   */
  const create = async (args: readonly string[]) => {
    const runId = markedRun(args, installationId)
    if (active || (pending !== undefined && pending !== runId))
      throw new Error('Unresolved Docker create')
    active = true
    try {
      const settle = async (id?: string) => {
        // Empty inventory cannot rule out a create still being processed by Docker.
        id ??= await lookup(runId)
        if (!id) throw new Error('Unresolved Docker create')
        pending = undefined
        return id
      }
      if (pending !== undefined) return await settle()
      if (await lookup(runId)) throw new Error('Docker check already exists')
      return await dispatch(runId, async () => {
        pending = runId
        const expectCreated = (stdout: string) => confirm(stdout.trim(), runId)
        const submitted = command([...args]).then(expectCreated)
        return settle(await submitted.catch(() => undefined))
      })
    } finally {
      active = false
    }
  }
  return Object.assign(create, { blocked: () => pending !== undefined })
}
