import assert from 'node:assert/strict'
import { isDeepStrictEqual } from 'node:util'

import { z } from 'zod'

import type { MaterialOperations } from '../../materials/index.ts'
import type {
  ApprovedIndexTarget,
  IndexRetirementAttempt,
  IndexRetirementEvidence,
  WriteIndexRetirement,
} from '../service/finish-course-deletion.ts'

type Target = ApprovedIndexTarget
type Session = { readonly id: string }
type Endpoint = { readonly port: number; readonly header?: string | undefined }
type Command = Endpoint & {
  method: string | undefined
  path: string
  body?: unknown
  bodyFile?: string | undefined
}
type Response = { kind: 'response'; status: number; body: unknown } | { kind: 'timeout' }
export type QualifiedDeletionStore = NonNullable<
  Awaited<ReturnType<MaterialOperations['qualifiedLocalStore']>>
>
type CourseIndexWork = Readonly<{
  collection: string
  pointId: string
  phase: 'prove' | 'delete' | 'readback'
}>
export const COURSE_INDEX_CLEANUP_NEXT = [
  'Only if the owned local Qdrant is already qualified in this turn, use the same direct scoped curl form and authorization header file as the local search recipe. Do not start a service for cleanup.',
  'For each listed collection, begin at its phase. At prove: POST /collections/{collection}/points with {"ids":["{pointId}"],"with_payload":true,"with_vector":false}; continue only when the exact point is found.',
  'At delete: DELETE /collections/{collection} without a body, once only. After dispatch, even if the acknowledgement is uncertain, use GET /collections/{collection}/exists with no body. At readback: only that GET, never another DELETE.',
  'Readback is successful only with HTTP 200 and result.exists false; an earlier missing point, error or 404 is not proof. Do not list or sweep collections, change the endpoint, or mention working identifiers to the learner.',
  'If the permitted store is unavailable, leave cleanup pending. At a later already-qualified use in this conversation, the same learn_discard request may return new working data without a second confirmation; act only on phases it supplies. A definitely unlaunched call can be offered again; do not replay a dispatched or uncertain DELETE.',
].join(' ')
type OwnedPoint = { id: string; payload: object }
type Scope = {
  targets: readonly Target[]
  receipts: readonly IndexRetirementEvidence[]
  callingSessionId: string
  stillVerified(): boolean
}
interface Ports {
  collectionSlot: (collection: string) => Pick<Target, 'courseId' | 'baseNumber'> | undefined
  scope(courseId: string): Scope | undefined
  change: WriteIndexRetirement
  readPoint(
    target: Target,
    signal: AbortSignal,
  ): Promise<
    | {
        collection: string
        point: OwnedPoint
        pointChecksum: string
      }
    | undefined
  >
  resume(courseId: string): Promise<void>
}
type Entry = {
  target: Target
  point: OwnedPoint
  path: string
  collection: string
  phase: CourseIndexWork['phase']
  attempt: IndexRetirementAttempt
  origin?: { lease: QualifiedDeletionStore; revoked?: boolean }
  busy?: boolean
}
type Arm = { entries: readonly Entry[]; lease: QualifiedDeletionStore; revoked?: boolean }
const HTTP_OK = 200
const resultBody = z.object({ result: z.unknown() })
const absent = z.strictObject({ exists: z.literal(false) })
const pointRequest = (id: string) => ({ ids: [id], with_payload: true, with_vector: false })
const identity = (target: Target) => JSON.stringify(target)
function originCurrent(origin: NonNullable<Entry['origin']>) {
  if (!origin.lease.current()) origin.revoked = true
  return !origin.revoked
}
function canOffer(entry: Entry | undefined, receipt?: IndexRetirementEvidence): entry is Entry {
  if (!entry) return false
  if (!receipt) return entry.phase !== 'readback'
  if (entry.phase !== 'readback' || !isDeepStrictEqual(entry.attempt, receipt)) return false
  assert(entry.origin, 'An attempted DELETE must have exact origin evidence')
  return originCurrent(entry.origin)
}

const targetKey = ({ courseId, baseNumber }: Target) => `${courseId}/${String(baseNumber)}`

function result(reply: Response | undefined) {
  if (reply?.kind === 'response' && reply.status === HTTP_OK)
    return resultBody.safeParse(reply.body).data?.result
}

function commandStage(command: Command, { path }: Entry) {
  if (command.path === `${path}/points` && command.method === 'POST') return 'prove'
  if (command.path === path && command.method === 'DELETE') return 'delete'
  if (command.path === `${path}/exists` && command.method === 'GET') return 'readback'
}

function deleteAddress(command: Command | undefined, collectionSlot: Ports['collectionSlot']) {
  if (command?.method !== 'DELETE' || command.body !== undefined || command.bodyFile) return
  const prefix = '/collections/'
  if (command.path.startsWith(prefix)) return collectionSlot(command.path.slice(prefix.length))
}

/**
 * Use only the original decision and settled native results, never issue vendor commands.
 * @param ports Original deciding proof, stored point evidence and ordinary cleanup continuation.
 * @returns Opening-local admissions and independently observed absence receipts.
 */
export function bindCourseIndexCleanup(ports: Ports) {
  const entries = new Map<string, Entry>()
  const armed = new WeakMap<Session, Arm>()

  /**
   * Bind evidence once per approval and never lose a possible effect on an equivalent prepare.
   * @param target Exact base slot from the deciding proof.
   * @param signal Bounds reading its original saved source result.
   * @param canStart Whether the exact decision still has no durable attempt.
   * @returns Retained evidence, or no target on this store opening.
   */
  async function entryFor(target: Target, signal: AbortSignal, canStart: boolean) {
    const key = identity(target)
    const existing = entries.get(key)
    if (existing) {
      // Reprove a point if its lease expired, but never rearm a DELETE already dispatched.
      const { origin } = existing
      if (origin && existing.phase === 'delete' && !existing.busy && !originCurrent(origin)) {
        existing.phase = 'prove'
        delete existing.origin
      }
      return existing
    }
    if (!canStart) return
    const evidence = await ports.readPoint(target, signal)
    if (!evidence) return
    const { collection, point, pointChecksum } = evidence
    const { checksum, confirmationId } = target
    const entry: Entry = entries.get(key) ?? {
      target,
      point,
      collection,
      path: `/collections/${collection}`,
      phase: 'prove',
      attempt: {
        confirmationId,
        key: targetKey(target),
        checksum,
        pointId: point.id,
        pointChecksum,
        phase: 'attempted',
      },
    }
    entries.set(key, entry)
    return entry
  }

  /**
   * Keep the original local observation through source reads, projection and actual reply.
   * @param courseId The addressed pending deletion.
   * @param session The original Session object and retained owner identity.
   * @param signal Bounds the discard operation.
   * @param lease The original qualified native turn and workspace.
   * @returns Optional model-only work and a separate reply-time release.
   */
  async function prepare(
    courseId: string,
    session: Session,
    signal: AbortSignal,
    lease: QualifiedDeletionStore,
  ) {
    const scope = ports.scope(courseId)
    if (!scope || scope.callingSessionId !== session.id || !lease.current()) return
    let lost = false
    const current = () => {
      if (!lost) lost = signal.aborted || !lease.current() || !scope.stillVerified()
      return !lost
    }
    const selected: Entry[] = []
    for (const target of scope.targets) {
      const { receipts } = scope
      const receipt = receipts.find(({ key }) => key === targetKey(target))
      if (receipt?.phase === 'absent') continue
      const entry = await entryFor(target, signal, !receipt)
      if (!current()) return
      if (canOffer(entry, receipt)) selected.push(entry)
    }
    const work = selected.map(({ collection, point, phase }) => ({
      collection,
      pointId: point.id,
      phase,
    }))
    if (work.length === 0) return
    return {
      work,
      current,
      release() {
        if (current()) armed.set(session, { entries: selected, lease })
      },
    }
  }

  function revoke(arm: Arm) {
    arm.revoked = true
    for (const entry of arm.entries) {
      if (entry.origin) entry.origin.revoked = true
    }
  }

  /**
   * @param session The actual native caller, never the ID supplied by the command.
   * @param command The proposed direct collection DELETE.
   * @param lease Current workspace and exact endpoint qualification.
   * @returns A denial only; the durable receipt can never authorize a vendor effect.
   */
  function recordedDelete(session: Session, command: Command, lease?: QualifiedDeletionStore) {
    const address = deleteAddress(command, ports.collectionSlot)
    const { port, header } = command
    if (!address || !lease?.current() || !lease.matches({ port, header })) return
    const scope = ports.scope(address.courseId)
    // The scope reader has already proved the exact deciding row in this synchronous section.
    if (scope?.callingSessionId !== session.id) return
    const target = scope.targets.find(({ baseNumber }) => baseNumber === address.baseNumber)
    if (!target) return
    const approval = [targetKey(target), target.confirmationId, target.checksum]
    const recorded = scope.receipts.some(({ key, confirmationId, checksum }) =>
      isDeepStrictEqual([key, confirmationId, checksum], approval),
    )
    // Durable evidence has no live origin/result consumer and can only prevent dispatch.
    if (recorded)
      return { workspace: lease.workspace, current: () => lease.current(), original: () => true }
  }

  /**
   * Bind one exact stage to the same qualified instance and the current acknowledged scope.
   * @param session The live native caller, not an address from the command.
   * @param command Decoded by the existing G8 direct command handler.
   * @param lease Current qualified store captured by the native caller's opening/turn.
   * @returns Only an addressed candidate; unrelated Bash is not a cleanup action.
   */
  function capture(session: Session, command: Command | undefined, lease?: QualifiedDeletionStore) {
    const arm = armed.get(session)
    if (arm) {
      const sameTurn = lease?.turn === arm.lease.turn && lease.workspace === arm.lease.workspace
      if (!sameTurn || !arm.lease.current()) revoke(arm)
      if (!command) return
      for (const entry of arm.entries) {
        const stage = commandStage(command, entry)
        if (!stage) continue
        return captureStage(session, arm, entry, stage, command)
      }
    }
  }

  /**
   * Claim before dispatch. A dispatched DELETE is never tried again automatically, including
   * when its ACK is lost. Same-origin authoritative readback alone can settle the uncertainty.
   * @param session The authorized Session captured by the released result.
   * @param arm The exact handoff accepted for this invocation.
   * @param entry One owned collection and the independently expected point.
   * @param stage Exact command stage identified before dispatch.
   * @param command The immutable native command intent.
   * @returns Hooks supported by the existing G8 native dispatcher.
   */
  function captureStage(
    session: Session,
    arm: Arm,
    entry: Entry,
    stage: CourseIndexWork['phase'],
    command: Command,
  ) {
    const { lease } = arm
    const { target, origin, attempt } = entry
    const address = { port: command.port, header: command.header }
    function stillOwned() {
      const scope = ports.scope(target.courseId)
      if (!scope?.stillVerified() || scope.callingSessionId !== session.id) return false
      if (scope.receipts.some(({ key, phase }) => key === attempt.key && phase === 'absent'))
        return false
      return scope.targets.some((item) => identity(item) === identity(target))
    }
    const current = () => {
      if (armed.get(session) !== arm || arm.revoked) return false
      if (!lease.current()) {
        revoke(arm)
        return false
      }
      if (!lease.matches(address)) return false
      if (origin && !originCurrent(origin)) return false
      return stillOwned()
    }
    let marked = false
    let dispatchedDelete = false
    async function restore() {
      if (!marked) return
      marked = false
      if (await ports.change(target.courseId, attempt, 'no-launch')) entry.phase = 'delete'
    }
    async function accept(reply: Response | undefined, signal: AbortSignal) {
      if (!current()) return
      const value = result(reply)
      if (stage === 'prove' && isDeepStrictEqual(value, [entry.point])) {
        entry.origin = { lease }
        entry.phase = 'delete'
      }
      if (stage === 'readback') {
        if (!absent.safeParse(value).success) return
        if (!(await ports.change(target.courseId, attempt, 'settle', signal, current))) return
        await ports.resume(target.courseId)
      }
    }
    const expectedBody = stage === 'prove' ? pointRequest(entry.point.id) : undefined
    const matchesBody = !command.bodyFile && isDeepStrictEqual(command.body, expectedBody)
    let claimed = false
    return {
      workspace: lease.workspace,
      current,
      // This exact armed command must not fall through if its deletion proof drops at dispatch.
      original: () => true,
      claim() {
        if (entry.busy || entry.phase !== stage) return false
        entry.busy = true
        claimed = true
        return true
      },
      before:
        stage === 'delete'
          ? async (signal: AbortSignal) => {
              marked = await ports
                .change(target.courseId, attempt, 'begin', signal, current)
                .catch(() => false)
              return marked
            }
          : undefined,
      dispatched() {
        if (stage !== 'delete') return
        entry.phase = 'readback'
        dispatchedDelete = true
      },
      noLaunch: restore,
      cancelled() {
        // Prior to the pre-dispatch notification, even a cancelled call did not enter the body.
        if (!dispatchedDelete) return restore()
      },
      accept: entry.phase === stage && matchesBody ? accept : undefined,
      release() {
        if (!claimed) return
        delete entry.busy
      },
    }
  }

  return {
    prepare,
    capture,
    recordedDelete,
    addresses: (session: Session, command: Command | undefined) =>
      armed.has(session) || deleteAddress(command, ports.collectionSlot) !== undefined,
  }
}
