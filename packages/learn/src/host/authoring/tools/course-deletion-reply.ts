import { isDeepStrictEqual } from 'node:util'

import type {
  ToolExecution,
  ToolExecutionResult,
  ToolRunContext,
  ToolsService,
} from '@deepseek-ai/dsh-tools'

type Context = ConstructorParameters<typeof ToolsService>[0]
type Agent = NonNullable<ToolRunContext['agent']>
type Session = Agent['session']
type Event = NonNullable<Session['currentBatchPublication']>
type Call = Extract<Event, { type: 'tool/call' }>
type CallSource = { seq: Call['seq'] } & Pick<Call['data'], 'turn' | 'step' | 'callId' | 'name'>
type Reply = Extract<Event, { type: 'tool/result' }>

export type CourseToolInvocation = Pick<
  ToolRunContext,
  'callId' | 'rootCallId' | 'token' | 'signal'
> & {
  agent: Agent
  readonly parent: ToolRunContext['parent']
}
type Cleanup = () => Promise<unknown>
interface ReplyGate {
  afterReply(cleanup: Cleanup): void
  release(): void
}
export type CourseDeletionReplies = (caller: CourseToolInvocation) => ReplyGate | undefined

interface RootCall {
  readonly call: CallSource
  readonly replied: Set<() => void>
  result?: ToolExecutionResult
}

interface SessionCalls {
  nextCall?: CallSource
  readonly roots: Map<ToolExecution['token'], RootCall>
}

function nativeReply(call: CallSource, event: Reply, result: ToolExecutionResult) {
  const { turn, step, message, error } = event.data
  const { callId } = call
  if (event.surfaceOp !== 'append' || event.seq <= call.seq) return false
  if (turn !== call.turn || step !== call.step) return false
  if (message.toolCallId !== callId || message.source.callId !== callId) return false
  return isDeepStrictEqual(
    [message.content, error, Boolean(message.isError)],
    [result.content, result.error?.info, result.isError],
  )
}

function claimCall(calls: SessionCalls, session: Session, exec: ToolExecution) {
  const call = calls.nextCall
  delete calls.nextCall
  // RC.4 appends tool/call synchronously immediately before root pipeline preparation.
  if (!call || call.seq + 1 !== session.seq) return
  if (exec.callId !== call.callId || exec.name !== call.name) return
  calls.roots.set(exec.token, { call, replied: new Set() })
}

function finishReply(calls: SessionCalls, event: Reply) {
  const sources = event.sourceEventSeqs
  if (sources?.length !== 1) return
  for (const [token, root] of calls.roots) {
    if (root.call.seq !== sources[0] || !root.result) continue
    if (!nativeReply(root.call, event, root.result)) return
    calls.roots.delete(token)
    for (const notify of root.replied) notify()
    return
  }
}

/**
 * @param ctx The native Host scope; an unproved reply leaves cleanup to startup recovery.
 * @returns A reservation bound to an exact native root execution when one was proved.
 */
export function registerCourseDeletionReplies(ctx: Context): CourseDeletionReplies {
  const sessions = new WeakMap<Session, SessionCalls>()
  const run = (cleanup: Cleanup) =>
    void cleanup().catch(() => {
      ctx.logger('dsh-learn').warn('Confirmed course cleanup did not complete')
    })
  ctx.on('session/event', (session, event) => {
    if (session.currentBatchPublication !== event) return
    if (event.type === 'tool/call') {
      const calls: SessionCalls = sessions.get(session) ?? { roots: new Map() }
      const { turn, step, callId, name } = event.data
      calls.nextCall = { seq: event.seq, turn, step, callId, name }
      sessions.set(session, calls)
      return
    }
    const calls = sessions.get(session)
    if (!calls) return
    if (event.type === 'turn/end') sessions.delete(session)
    if (event.type === 'tool/result') finishReply(calls, event)
  })
  ctx.on('tools/pre-execute', (exec, next) => {
    const session = exec.agent?.session
    if (session && !exec.parent) {
      const calls = sessions.get(session)
      if (calls) claimCall(calls, session, exec)
    }
    return next()
  })
  ctx.on('tools/result', (exec, result) => {
    const session = exec.agent?.session
    if (!session) return undefined
    const calls = sessions.get(session)
    const root = calls?.roots.get(exec.token)
    if (root?.replied.size) root.result = result
    else calls?.roots.delete(exec.token)
    return undefined
  })
  return ({ agent, token, parent, rootCallId }) => {
    // PTC propagates the root ID and the enclosing execution's opaque token.
    const root = sessions.get(agent.session)?.roots.get(parent?.token ?? token)
    if (root?.call.callId !== rootCallId) return
    let replied = false
    let effect: Cleanup | undefined
    const notify = () => {
      replied = true
      if (effect) run(effect)
    }
    root.replied.add(notify)
    return {
      afterReply(cleanup) {
        if (replied) run(cleanup)
        else effect = cleanup
      },
      release() {
        if (!effect) root.replied.delete(notify)
      },
    }
  }
}
