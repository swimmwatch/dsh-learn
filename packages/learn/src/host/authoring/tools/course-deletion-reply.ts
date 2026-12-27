import { isDeepStrictEqual } from 'node:util'

import type {
  ToolExecution,
  ToolExecutionResult,
  ToolRunContext,
  ToolsService,
  ToolStep,
} from '@deepseek-ai/dsh-tools'

type Context = ConstructorParameters<typeof ToolsService>[0]
type Agent = NonNullable<ToolRunContext['agent']>
type Session = Agent['session']
type Event = NonNullable<Session['currentBatchPublication']>
type Call = Extract<Event, { type: 'tool/call' }>
type CallSource = { seq: Call['seq'] } & Call['data']
type Reply = Extract<Event, { type: 'tool/result' }>
type ModelReply = Extract<Event, { type: 'assistant/message' }>
type CallId = CallSource['callId']
type Token = ToolExecution['token']

export type CourseToolInvocation = Pick<
  ToolRunContext,
  'callId' | 'rootCallId' | 'token' | 'signal'
> & {
  agent: Agent
  readonly parent: ToolRunContext['parent']
  readonly toolStep: ToolRunContext['toolStep']
}
type Cleanup = () => Promise<unknown>
interface ReplyGate {
  afterReply(cleanup: Cleanup): void
  release(): void
}
export type CourseDeletionReplies = (caller: CourseToolInvocation) => ReplyGate | undefined
export type PrepareCourseReplyStep = (session: Session, toolStep: ToolStep) => void

interface RootCall {
  readonly call: CallSource
  readonly replied: Set<() => void>
  token?: Token
  result?: ToolExecutionResult
}

interface Position {
  turn: number
  step: number
}

interface ActiveStep extends Position {
  readonly model: ToolStep
  readonly roots: Map<CallId, RootCall>
  declarations?: Map<CallId, { name: string; arguments: string } | null>
}

function nativeReply(call: CallSource, event: Reply, result: ToolExecutionResult) {
  const { message, error, meta } = event.data
  if (event.surfaceOp !== 'append' || event.seq <= call.seq) return false
  if (message.source.callId !== call.callId) return false
  return isDeepStrictEqual(
    [message.content, error, Boolean(message.isError), meta],
    [result.content, result.error?.info, result.isError, result.meta],
  )
}

function sameStep(step: ActiveStep, position: Position) {
  return step.turn === position.turn && step.step === position.step
}

function admitModelReply(step: ActiveStep, event: ModelReply) {
  if (step.declarations || event.surfaceOp !== 'append') {
    step.declarations = new Map()
    step.roots.clear()
    return
  }
  step.declarations = new Map()
  for (const block of event.data.message.content) {
    if (block.type !== 'tool-call') continue
    step.declarations.set(block.id, step.declarations.has(block.id) ? null : block)
  }
}

function recordCall(step: ActiveStep, event: Call) {
  const { callId, name, arguments: args } = event.data
  const declared = step.declarations?.get(callId)
  step.declarations?.delete(callId)
  const duplicate = step.roots.delete(callId)
  if (duplicate || declared?.name !== name || declared.arguments !== args) return
  step.roots.set(callId, { call: { seq: event.seq, ...event.data }, replied: new Set() })
}

function finishReply(step: ActiveStep, event: Reply) {
  const sources = event.sourceEventSeqs
  if (sources?.length !== 1) return
  const id = event.data.message.toolCallId
  const root = step.roots.get(id)
  if (!root?.result || root.call.seq !== sources[0]) return
  if (!nativeReply(root.call, event, root.result)) return
  step.roots.delete(id)
  for (const notify of root.replied) notify()
}

function matchingRoot(root: RootCall, exec: ToolExecution) {
  if (
    !isDeepStrictEqual(
      [root.token, root.call.callId, root.call.name],
      [exec.token, exec.callId, exec.name],
    )
  )
    return false
  try {
    const args: unknown = JSON.parse(root.call.arguments)
    return isDeepStrictEqual(args, exec.arguments)
  } catch {
    return false
  }
}

/**
 * @param ctx The native Host scope; an unproved reply leaves cleanup to startup recovery.
 * @returns Preparation and reservation ports for the native model step and tool body.
 */
export function registerCourseDeletionReplies(ctx: Context): {
  prepareStep: PrepareCourseReplyStep
  reserve: CourseDeletionReplies
} {
  const prepared = new WeakMap<Session, ToolStep | null>()
  const active = new WeakMap<Session, ActiveStep>()
  const usedModels = new WeakSet<ToolStep>()
  const run = (cleanup: Cleanup) =>
    void cleanup().catch(() => {
      ctx.logger('dsh-learn').warn('Confirmed course cleanup did not complete')
    })
  ctx.on('session/event', (session, event) => {
    if (session.currentBatchPublication !== event) return
    if (event.type === 'step/start') {
      const model = prepared.get(session)
      prepared.delete(session)
      active.delete(session)
      if (model) {
        usedModels.add(model)
        active.set(session, { ...event.data, model, roots: new Map() })
      }
      return
    }
    if (event.type === 'turn/end') {
      prepared.delete(session)
      active.delete(session)
      return
    }
    const step = active.get(session)
    if (step) observeStepEvent(step, event, () => active.delete(session))
  })
  ctx.on('tools/result', (exec, result) => {
    const { agent, rootCallId, toolStep, parent } = exec
    if (!agent || parent) return undefined
    const step = active.get(agent.session)
    if (!step || step.model !== toolStep) return undefined
    const root = step.roots.get(rootCallId)
    if (root?.replied.size && matchingRoot(root, exec)) root.result = result
    else step.roots.delete(rootCallId)
    return undefined
  })
  return {
    prepareStep(session, model) {
      if (usedModels.has(model)) return
      const before = prepared.get(session)
      prepared.set(session, before === undefined || before === model ? model : null)
    },
    reserve({ agent, token, parent, rootCallId, toolStep }) {
      const step = active.get(agent.session)
      if (!step || step.model !== toolStep) return
      const root = step.roots.get(rootCallId)
      if (!root) return
      // The body sees the native token even when approval bypassed earlier middleware.
      const rootToken = parent?.token ?? token
      if (root.token && root.token !== rootToken) {
        step.roots.delete(rootCallId)
        return
      }
      root.token = rootToken
      return waitForReply(root, run)
    },
  }
}

function observeStepEvent(step: ActiveStep, event: Event, close: () => void) {
  switch (event.type) {
    case 'assistant/message':
    case 'tool/call':
    case 'tool/result':
    case 'step/end':
      if (!sameStep(step, event.data)) return
      if (event.type === 'assistant/message') admitModelReply(step, event)
      else if (event.type === 'tool/call') recordCall(step, event)
      else if (event.type === 'tool/result') finishReply(step, event)
      else close()
  }
}

function waitForReply(root: RootCall, run: (cleanup: Cleanup) => void): ReplyGate {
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
