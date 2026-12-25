import { admitsRequest, CHANGE, CHANGE_ERRORS, type ChangeErrorCode } from './change-contract.ts'
import { coordinateChanges } from './change-coordinator.ts'
import type { startRunnerServer } from './local-server.ts'

type Handler = NonNullable<Parameters<typeof startRunnerServer>[3]>
const reject = (code: ChangeErrorCode) => ({
  status: CHANGE_ERRORS[code],
  body: { error: { code, message: 'Runner request rejected' } },
})

export const changeRoutes = (
  profiles: readonly string[],
  ...options: Parameters<typeof coordinateChanges>
): Handler => {
  const changes = coordinateChanges(...options)
  return async (input) => {
    if (input.operation !== 'putChange') {
      const change =
        input.operation === 'getChange'
          ? await changes.get(input.changeId, input.waitMs)
          : changes.stop(input.changeId)
      return change ? { status: CHANGE.ok, body: change } : reject('change-not-found')
    }
    if (!admitsRequest(input.body, profiles)) return reject('profile-not-found')
    const reply = changes.put(input.changeId, input.body)
    return typeof reply === 'string'
      ? reject(reply)
      : { status: reply.fresh ? CHANGE.accepted : CHANGE.ok, body: reply.change }
  }
}
