import type { ToolsService, ToolStep } from '@deepseek-ai/dsh-tools'

import type { CourseToolInvocation, PrepareCourseReplyStep } from './course-deletion-reply.ts'

type Context = ConstructorParameters<typeof ToolsService>[0]
type Agent = CourseToolInvocation['agent']
type Session = Agent['session']
type SessionEvent = NonNullable<Session['currentBatchPublication']>
type ClaimRemoval = Extract<SessionEvent, { type: 'agent/inbox/spliced' }> & {
  data: { removedCount: number }
}
type Boundary = Extract<
  SessionEvent,
  { type: 'turn/start' | 'turn/end' | 'step/start' | 'step/end' }
>
type Event = Boundary | ClaimRemoval
type Opening = { agent: Agent; messageId: string }
type Claims = { removed: number; claimed: number; queuedTurn: boolean; last?: Opening }
type Turn = {
  number: number
  lifetime: AbortController
  step: number
  stepOpen: boolean
  claims?: Claims
  opening?: Opening | undefined
  executor?: Agent
  prepared?: ToolStep | null
  active?: ToolStep
}
type Observations = { next: number; pending: Promise<void>; unsettled: number; turn?: Turn }
export type ReadCourseOpeningMessage = (caller: CourseToolInvocation) => Promise<string | undefined>
export type CaptureCourseTurn = (caller: CourseToolInvocation) => Promise<
  | {
      identity: AbortSignal
      live(): boolean
    }
  | undefined
>

/**
 * Keep asynchronous verification in native occurrence order with claims and prompt preparation.
 * @param observed One live Session's ordered observation state.
 * @param observe Apply a verified boundary or its associated live notification.
 */
function enqueue(observed: Observations, observe: () => void | Promise<void>) {
  observed.unsettled++
  observed.pending = observed.pending.then(observe).finally(() => {
    observed.unsettled--
  })
}

function isOpeningBoundary(event: SessionEvent): event is Event {
  switch (event.type) {
    case 'turn/start':
    case 'turn/end':
    case 'step/start':
    case 'step/end':
      return true
    case 'agent/inbox/spliced':
      // Only a removal from the inbox's native claim has no insertions or cancellation outcome.
      return (
        event.data.removedCount !== undefined &&
        event.data.outcome === undefined &&
        event.data.inserted.length === 0
      )
    default:
      return false
  }
}

function countRemovals(claims: Claims, { data }: ClaimRemoval) {
  const removed = data.removedCount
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
 * Verify exactly the delivered scalar boundary, never a range of transcript history.
 * @param session The mounted native Session whose tail is already committed.
 * @param event The offered boundary; the presence of a notification alone proves nothing.
 * @returns Exact acceptance, a mismatched notification, or unknown on read failure.
 */
async function committedScalar(session: Session, event: Event) {
  const end = session.seq
  const start = end - 1
  if (session.currentBatchPublication !== undefined || event.seq !== start) return false
  // The committed tail index is also the start offset of this one-event range.
  return session.readEvents(start as Session['seq'], end).then(
    ([accepted]) => accepted === event,
    () => undefined,
  )
}

function observeBoundary(observed: Observations, event: Event) {
  observed.next = event.seq + 1
  if (event.type === 'turn/start') {
    observed.turn?.lifetime.abort()
    observed.turn = {
      number: event.data.turn,
      lifetime: new AbortController(),
      step: 0,
      stepOpen: false,
      claims: { removed: 0, claimed: 0, queuedTurn: false },
    }
    return
  }
  const turn = observed.turn
  if (!turn) return
  if (event.type === 'turn/end' && event.data.turn === turn.number) endTurn(observed)
  else observeTurn(turn, event)
}

function endTurn(observed: Observations) {
  const turn = observed.turn
  delete observed.turn
  turn?.lifetime.abort()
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
  captureTurn: CaptureCourseTurn
} {
  const sessions = new WeakMap<Session, Observations>()
  const usedModels = new WeakSet<ToolStep>()
  const liveObservations = (session: Session) =>
    ctx.get('sessions')?.get(session.id) === session ? sessions.get(session) : undefined
  ctx.inject(['sessions'], (scope) => {
    const seed = (session: Session) => {
      sessions.set(session, { next: session.seq, pending: Promise.resolve(), unsettled: 0 })
    }
    // Neither pre-mount events nor the restored/rewound seed may begin an observed turn.
    for (const session of scope.sessions.list()) seed(session)
    scope.on('session/created', seed)
    scope.on('session/disposed', (session) => {
      const observed = sessions.get(session)
      sessions.delete(session)
      if (observed) endTurn(observed)
    })
  })
  const endAgentTurn = (agent: Agent) => {
    const observed = sessions.get(agent.session)
    if (observed?.turn?.executor === agent) endTurn(observed)
  }
  ctx.on('agent/disposed', ({ agent }) => {
    endAgentTurn(agent)
  })
  ctx.on('agent/status', ({ agent, status }) => {
    if (status === 'idle') endAgentTurn(agent)
  })
  ctx.on('agent/inbox/claimed', ({ agent, message, turn }) => {
    const observed = sessions.get(agent.session)
    if (!observed) return
    const opening = { agent, messageId: message.id }
    enqueue(observed, () => {
      const current = observed.turn
      if (current?.number !== turn || !current.claims) return
      current.claims.claimed++
      current.claims.last = opening
    })
  })
  ctx.on('session/event', (session, event) => {
    const observed = sessions.get(session)
    if (!observed || event.seq < observed.next || !isOpeningBoundary(event)) return
    const committed = committedScalar(session, event)
    enqueue(observed, async () => {
      if (event.seq < observed.next) return
      const proof = await committed
      if (proof === undefined) {
        // A missing proof may conceal a close; do not retain authority or admit its replay.
        observed.next = event.seq + 1
        endTurn(observed)
      } else if (proof) observeBoundary(observed, event)
    })
  })
  async function inCurrentStep<T>(
    { agent, toolStep }: CourseToolInvocation,
    use: (turn: Turn, observed: Observations) => T,
  ) {
    const { session } = agent
    const observed = sessions.get(session)
    if (!observed || !toolStep) return
    const pending = observed.pending
    await pending
    if (observed.pending !== pending || liveObservations(session) !== observed) return
    const turn = observed.turn
    if (turn?.active === toolStep) return use(turn, observed)
  }
  return {
    prepare(session, model) {
      const observed = sessions.get(session)
      if (!observed) return
      enqueue(observed, () => {
        const turn = observed.turn
        if (!turn || turn.stepOpen || usedModels.has(model)) return
        usedModels.add(model)
        turn.prepared = turn.prepared === undefined ? model : null
      })
    },
    read(caller) {
      return inCurrentStep(caller, ({ opening }) => {
        if (opening?.agent === caller.agent) return opening.messageId
      })
    },
    captureTurn(caller) {
      const { agent, signal } = caller
      const { session } = agent
      return inCurrentStep(caller, (turn, observed) => {
        if (turn.executor !== agent) return
        return {
          identity: turn.lifetime.signal,
          live: () => {
            const currentTurn = observed.unsettled === 0 && observed.turn === turn
            if (signal.aborted || !currentTurn || liveObservations(session) !== observed)
              return false
            return ctx.get('agents')?.get(session.id) === agent
          },
        }
      })
    },
  }
}

/**
 * Bind the prepared model only to a matching committed step; unrelated events grant no access.
 * @param turn The currently observed turn, not reconstructed from prior log entries.
 * @param event The live committed Session publication.
 */
function observeTurn(turn: Turn, event: Event) {
  switch (event.type) {
    case 'agent/inbox/spliced':
      if (turn.claims) countRemovals(turn.claims, event)
      break
    case 'step/start':
      enterStep(turn, event.data)
      break
    case 'step/end':
      // The pinned loop drains the current step before ending it or starting another.
      if (event.data.turn === turn.number && event.data.step === turn.step) {
        turn.stepOpen = false
        delete turn.active
      }
  }
}

/**
 * Only the first entered step selects an opener; every entered step spends its prepared model.
 * @param turn The currently observed turn and its pending preparation.
 * @param position Turn and step confirmed by the scalar boundary.
 * @param position.turn The native turn number, which must still be observed.
 * @param position.step The native step position, consecutive within the turn.
 */
function enterStep(turn: Turn, position: { turn: number; step: number }) {
  if (position.turn !== turn.number || position.step !== turn.step + 1) return
  turn.step = position.step
  turn.stepOpen = true
  if (turn.claims) turn.opening = selectOpening(turn.claims)
  delete turn.claims
  const model = turn.prepared
  delete turn.prepared
  if (model) {
    turn.active = model
    turn.executor = model.agent
  } else delete turn.active
}
