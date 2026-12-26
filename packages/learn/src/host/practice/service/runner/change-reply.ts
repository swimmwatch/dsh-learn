import { CHANGE, matchChangeError, type RunnerChangeReply } from './change-contract.ts'
import { decodeChangeRecord, hasFields, nonempty } from './change-record.ts'
import { runnerError } from './status-contract.ts'

const isSuccess = (
  status: number | undefined,
  put: boolean,
): status is typeof CHANGE.ok | typeof CHANGE.accepted =>
  status === CHANGE.ok || (put && status === CHANGE.accepted)

export const decodeChangeReply = (
  { status, body }: { status: number | undefined; body: unknown },
  id: string,
  put: boolean,
): RunnerChangeReply | undefined => {
  if (isSuccess(status, put)) {
    const change = decodeChangeRecord(body, id)
    if (change && (status === CHANGE.ok || change.state === 'running'))
      return { status, body: change }
    return
  }
  if (!hasFields(body, 'error') || !hasFields(body.error, 'code', 'message')) return
  const error = matchChangeError(body.error.code, status, put)
  if (error && nonempty(body.error.message))
    return { status: error.status, body: runnerError(error.code) }
}
