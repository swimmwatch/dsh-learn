import type { ToolsService, ToolStep } from '@deepseek-ai/dsh-tools'

import type { CourseToolInvocation, PrepareCourseReplyStep } from './course-deletion-reply.ts'

type Context = ConstructorParameters<typeof ToolsService>[0]
type Agent = CourseToolInvocation['agent']
type Session = Agent['session']
type Event = NonNullable<Session['currentBatchPublication']>
type Opening = { agent: Agent; messageId: string }
type Claims = { removed: number; claimed: number; queuedTurn: boolean; last?: Opening }
type Turn = {
  number: number
  claims?: Claims
  opening?: Opening | undefined
  prepared?: ToolStep | null
  active?: ToolStep
}
export type ReadCourseOpeningMessage = (caller: CourseToolInvocation) => string | undefined

function countRemovals(claims: Claims, { data }: Extract<Event, { type: 'agent/inbox/spliced' }>) {
  // The host logs voluntary removals as cancelled; inserts alone claim nothing.
  const removed = data.removedCount
  if (removed === undefined || data.outcome === 'canceled') return
  claims.removed += removed
  if (data.target === 'next-turn' && removed === 1) claims.queuedTurn = true
}

function selectOpening(claims: Claims): Opening | undefined {
  // rc.4 emits steering claims first and the queued turn claim last. A steering-only
  // batch is usable only when it has one message and thus no competing opener.
  if (claims.claimed !== claims.removed) return
  if (claims.queuedTurn || claims.claimed === 1) return claims.last
}

/**
 * Capture the native claim occurrence only during the first step's preparation. The same turn
 * may receive further steering claims; they must never replace its opener. The prompt's exact
 * ToolStep has to become current via a committed boundary before a body can use the claim.
 * @param ctx The native mount scope that owns the observations.
 * @returns Preparation and lookup ports; they retain no message body or history.
 */
export function registerCourseOpeningMessages(ctx: Context): {
  prepare: PrepareCourseReplyStep
  read: ReadCourseOpeningMessage
} {
  const turns = new WeakMap<Session, Turn>()
  const usedModels = new WeakSet<ToolStep>()
  ctx.on('agent/inbox/claimed', ({ agent, message, turn }) => {
    const observed = turns.get(agent.session)
    if (observed?.number !== turn || !observed.claims) return
    observed.claims.claimed++
    observed.claims.last = { agent, messageId: message.id }
  })
  ctx.on('session/event', (session, event) => {
    if (session.currentBatchPublication !== event) return
    if (event.type === 'turn/start') {
      turns.set(session, {
        number: event.data.turn,
        claims: { removed: 0, claimed: 0, queuedTurn: false },
      })
      return
    }
    const turn = turns.get(session)
    if (!turn) return
    if (event.type === 'turn/end' && event.data.turn === turn.number) turns.delete(session)
    else observeTurn(turn, event, usedModels)
  })
  return {
    prepare(session, model) {
      const turn = turns.get(session)
      if (!turn || usedModels.has(model)) return
      const before = turn.prepared
      turn.prepared = before === undefined || before === model ? model : null
    },
    read({ agent, toolStep }) {
      const turn = turns.get(agent.session)
      if (!turn || !toolStep || turn.active !== toolStep) return
      const opening = turn.opening
      if (opening?.agent === agent) return opening.messageId
    },
  }
}

/**
 * Bind the prepared model only to a matching committed step; unrelated events grant no access.
 * @param turn The currently observed turn, not reconstructed from prior log entries.
 * @param event The live committed Session publication.
 * @param usedModels Prevent reusing a model stamp after its original step.
 */
function observeTurn(turn: Turn, event: Event, usedModels: WeakSet<ToolStep>) {
  switch (event.type) {
    case 'agent/inbox/spliced':
      if (turn.claims) countRemovals(turn.claims, event)
      break
    case 'step/start': {
      if (event.data.turn !== turn.number) return
      if (turn.claims) turn.opening = selectOpening(turn.claims)
      delete turn.claims
      const model = turn.prepared
      delete turn.prepared
      delete turn.active
      if (model) {
        usedModels.add(model)
        turn.active = model
      }
      break
    }
    case 'step/end':
      // The pinned loop drains the current step before ending it or starting another.
      if (event.data.turn === turn.number) delete turn.active
  }
}
