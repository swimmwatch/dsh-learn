import { isDeepStrictEqual } from 'node:util'

import { z } from 'zod'

import { matchesBuildBasis, MAX_PORTION_FRAGMENTS } from '../model/knowledge-base.ts'
import { prepareLocalPortion } from '../model/local-portion.ts'
import { knowledgeBaseBasis } from '../service/preview-knowledge-base.ts'
import {
  failLocalPortion,
  publishKnowledgeBasePortion,
} from '../service/publish-knowledge-base-portion.ts'
import type { BuildAdmissionPorts } from '../service/start-knowledge-base.ts'
import type { bindBuildExecutors, BuildTurn } from '../service/stop-knowledge-base.ts'
import { readEmbeddingReply } from './native-local-search-command.ts'

const HTTP_OK = 200
const unverified = { kind: 'unverified' } as const
type Data = NonNullable<ReturnType<typeof prepareLocalPortion>>
type Ports = Pick<BuildAdmissionPorts, 'eligible'> &
  Parameters<typeof publishKnowledgeBasePortion>[0]
type PortionOutcome = Awaited<
  ReturnType<typeof publishKnowledgeBasePortion | typeof failLocalPortion>
>
type Executor = Pick<
  ReturnType<typeof bindBuildExecutors>,
  'capture' | 'commit' | 'settleUnwritten'
>
type Address = { courseId: string; operationId: string; previewId: string }
type Caller = {
  session: { id: string }
  turn: BuildTurn
  workspace: () => string | undefined
  signal: AbortSignal
}

const receipt = z.strictObject({ scope: z.unknown(), embeddings: z.unknown(), upsert: z.unknown() })
const embeddingCall = z.strictObject({
  request: z.unknown(),
  statusCode: z.literal(HTTP_OK),
  model: z.string(),
  data: z.unknown(),
})
const upsert = z.strictObject({
  method: z.literal('PUT'),
  collection: z.string(),
  wait: z.literal(true),
  statusCode: z.literal(HTTP_OK),
  status: z.literal('completed'),
  points: z.unknown(),
})
const pointEntry = z.strictObject({ id: z.string(), payload: z.unknown(), vector: z.unknown() })
const timeout = z.strictObject({
  scope: z.unknown(),
  singlePassageTimeout: z.strictObject({ index: z.number(), request: z.unknown() }),
})

const passageRequest = (model: string, input: string[]) => ({
  method: 'POST',
  path: '/v1/embeddings',
  body: { model, input, encoding_format: 'float' },
})

const boundedArray = (raw: unknown, limit: number): readonly unknown[] | undefined =>
  Array.isArray(raw) && raw.length > 0 && raw.length <= limit ? raw : undefined

function orderedVectors(raw: unknown, model: string, inputs: string[]) {
  const call = embeddingCall.safeParse(raw).data
  if (!call) return
  const entries = boundedArray(call.data, inputs.length)
  if (!entries) return
  const input = inputs.slice(0, entries.length)
  if (!isDeepStrictEqual(call.request, passageRequest(model, input))) return
  return readEmbeddingReply(call, model, input.length)?.data.map(({ embedding }) => embedding)
}

function confirmedUpsert(raw: unknown, data: Data, vectors: number[][]) {
  const result = upsert.safeParse(raw).data
  if (result?.collection !== data.collection) return false
  const points = boundedArray(result.points, data.points.length)
  if (points?.length !== data.points.length) return false
  return data.points.every(({ id, payload }, index) => {
    const point = pointEntry.safeParse(points[index]).data
    return (
      point?.id === id &&
      isDeepStrictEqual(point.payload, payload) &&
      isDeepStrictEqual(point.vector, vectors[index])
    )
  })
}

/**
 * Read only qualified, internal command facts. Generic shell stdout and arbitrary file contents are
 * not a producer of these facts, even if they serialize an apparent successful response.
 * @param raw The internal observation, never agent input or an unqualified tool result.
 * @param scope Capture identity from before external work, not reconstructed from the result.
 * @param model The exact admitted alias for every model request and response.
 * @param data Exact ordered inputs and expected points prepared from verified stored text.
 * @returns Whether one complete write for this portion is proved by the supplied observation.
 */
function confirmsPortion(raw: unknown, scope: object, model: string, data: Data) {
  const result = receipt.safeParse(raw).data
  if (result?.scope !== scope) return false
  const calls = boundedArray(result.embeddings, data.inputs.length)
  if (!calls) return false
  const vectors: number[][] = []
  for (const batch of calls) {
    const remaining = data.inputs.slice(vectors.length, vectors.length + MAX_PORTION_FRAGMENTS)
    const ordered = orderedVectors(batch, model, remaining)
    if (!ordered) return false
    vectors.push(...ordered)
  }
  if (vectors.length !== data.inputs.length) return false
  return confirmedUpsert(result.upsert, data, vectors)
}

function confirmsTimeout(raw: unknown, scope: object, model: string, data: Data) {
  const result = timeout.safeParse(raw).data
  if (result?.scope !== scope) return false
  const { index, request } = result.singlePassageTimeout
  if (!Number.isSafeInteger(index) || index < 0) return false
  const text = data.inputs[index]
  if (text === undefined) return false
  return isDeepStrictEqual(request, passageRequest(model, [text]))
}

const matchesVersion = (selected: { version: object }) => (source: { version: object }) =>
  isDeepStrictEqual(source.version, selected.version)

/**
 * Prepare from the original joined admission and reuse its fence when a verified result returns.
 * This Host-only consumer opens no result route and never invokes the agent or its local tools.
 * @param ports Same-opening verified source reader and acknowledged record writes.
 * @param execution The existing per-admission executor.
 * @param opening The private storage opening lifetime.
 * @returns The scoped preparation and result consumer, for an internal verified producer only.
 */
export function bindBuildPortions(ports: Ports, execution: Executor, opening: AbortSignal) {
  return async (requested: Address, caller: Caller) => {
    const address = Object.freeze({ ...requested })
    const { courseId, previewId } = address
    const { session, workspace, turn, signal } = caller
    const directory = workspace()
    const captured = execution.capture(address, turn, previewId)
    if (!directory || !captured) return unverified
    const admission = captured
    const staysLocal = () => !opening.aborted && !signal.aborted && workspace() === directory
    const result = await execution.commit(
      address,
      turn,
      admission,
      async (build, active, check) => {
        const { operation, base, parts } = build
        if (operation.starts.at(-1)?.sessionId !== session.id) return unverified
        const selected = parts.find(({ state }) => state !== 'read')
        if (selected?.state !== 'not-started') return { kind: 'no-portion' } as const
        const snapshot = await ports.eligible({ courseId }, active)
        if (snapshot.kind !== 'readable') return snapshot
        const basis = knowledgeBaseBasis(
          { courseId, generation: snapshot.previewBasis.generation },
          snapshot.value,
        )
        check()
        const failure = snapshot.checkCurrent()
        if (failure) return failure
        if (!staysLocal() || !matchesBuildBasis(build, basis)) return unverified
        const source = snapshot.value.sources.find(matchesVersion(selected))
        const data = prepareLocalPortion(base, selected, source)
        if (!data) return { kind: 'unbounded-portion' } as const
        const currentBasis = () => snapshot.previewBasis.isCurrent() && !snapshot.checkCurrent()
        return {
          kind: 'work',
          partId: selected.partId,
          model: base.model.modelName,
          data,
          basis,
          isCurrent: currentBasis,
        } as const
      },
      signal,
    )
    if (result?.kind !== 'committed') return result
    const work = result.value
    if (work.kind !== 'work') return work
    const { data, partId, model, basis, isCurrent } = work
    const observationScope = Object.freeze({
      session,
      opening,
      workspace: directory,
      turn: turn.identity,
      admission,
      address,
      basisKey: JSON.stringify(basis),
      partId,
    })
    let revoked = false
    let published: { kind: 'committed'; value: { kind: 'published'; partId: string } } | undefined
    let marked = false
    let failed = false
    let restored = false
    let unwritten:
      | (Omit<Parameters<Executor['settleUnwritten']>[0], 'stillUnwritten'> & {
          restore: (signal: AbortSignal) => Promise<void>
          release(): void
        })
      | undefined
    const scopeCurrent = () => {
      if (!staysLocal() || !isCurrent()) revoked = true
      return !revoked
    }
    const current = () =>
      scopeCurrent() && execution.capture(address, turn, previewId) === admission
    function decide(signal: AbortSignal, authorized: () => boolean, detail?: string) {
      return execution.commit<PortionOutcome>(
        address,
        turn,
        admission,
        (build, active, check) => {
          const requireCurrent = () => {
            check()
            if (!scopeCurrent() || !authorized())
              throw new Error('Local scope changed during publication')
          }
          return detail === undefined
            ? publishKnowledgeBasePortion(ports, build, partId, active, requireCurrent)
            : failLocalPortion(ports, build, partId, detail, active, requireCurrent)
        },
        signal,
      )
    }
    return {
      kind: 'prepared',
      observationScope,
      handoff: { ...structuredClone(data), model },
      current,
      /**
       * Mark only on allowed dispatch; roll back the exact original row for a known no-launch.
       * @param signal The allowed command's native lifetime.
       * @param authorized Whether the native dispatch still belongs to the qualified attempt.
       * @param retired Notify the native producer when the marked attempt closes.
       * @returns True only after the current portion has a usable processing acknowledgement.
       */
      async begin(signal: AbortSignal, authorized = current, retired?: () => void) {
        if (!authorized() || !current() || failed || signal.aborted) return false
        if (marked) return true
        const outcome = await execution.commit(
          address,
          turn,
          admission,
          async (build, active, check, attempt) => {
            const part = build.parts.find(({ state }) => state !== 'read')
            if (part?.partId !== partId || part.state !== 'not-started') return false
            check()
            if (!scopeCurrent() || !authorized()) return false
            const started = {
              ...part,
              state: 'processing',
              updatedAt: new Date().toISOString(),
            } as const
            await ports.recordPart(started, active)
            // A late mark ACK is not launch authority. Restore only this known unwritten part
            // while we still hold the course order, even when the command has been cancelled.
            if (active.aborted || !authorized() || !current()) {
              await ports.recordPart(part, opening)
              restored = true
              return false
            }
            if (retired) attempt.addEventListener('abort', retired, { once: true })
            unwritten = {
              admission,
              build,
              row: started,
              restore: (signal) => ports.recordPart(part, signal),
              release: () => {
                if (retired) attempt.removeEventListener('abort', retired)
              },
            }
            return true
          },
          signal,
        )
        marked = outcome?.kind === 'committed' && outcome.value
        return marked
      },
      async noLaunch(stillUnwritten: () => boolean) {
        const original = unwritten
        if (!original) return restored
        const acknowledged = await execution.settleUnwritten(
          {
            ...original,
            stillUnwritten: () => unwritten === original && stillUnwritten(),
          },
          original.restore,
        )
        if (acknowledged) {
          marked = false
          original.release()
          unwritten = undefined
          restored = true
        }
        return restored
      },
      fail(detail: string, signal: AbortSignal, authorized = current) {
        failed = true
        return decide(signal, authorized, detail)
      },
      /**
       * Confirm only the matched observation before requesting a deciding write.
       * @param observation Verified internal facts tied to this particular capture.
       * @param signal The current result delivery's cancellation in addition to the admission's.
       * @param authorized Whether the native observation still belongs to the qualified attempt.
       * @returns The acknowledged result or a scoped refusal, never a new attempt.
       */
      async consume(observation: unknown, signal: AbortSignal, authorized = scopeCurrent) {
        if (!marked || failed || !authorized()) return unverified
        signal.throwIfAborted()
        if (confirmsTimeout(observation, observationScope, model, data)) {
          failed = true
          return decide(
            signal,
            authorized,
            'Локальная модель не успела обработать даже один фрагмент.',
          )
        }
        if (!confirmsPortion(observation, observationScope, model, data)) return unverified
        // A replay of this confirmed result is not another guarded write on a now-done base.
        if (published) {
          return execution.capture(address, turn, previewId) === admission ? published : unverified
        }
        const outcome = await decide(signal, authorized)
        rememberPublication(outcome)
        return outcome
      },
    } as const
    function rememberPublication(outcome: Awaited<ReturnType<typeof decide>>) {
      if (outcome?.kind !== 'committed' || outcome.value.kind === 'unexpected-portion') return
      unwritten?.release()
      unwritten = undefined
      if (outcome.value.kind === 'published') {
        published = { kind: 'committed', value: outcome.value }
      }
    }
  }
}
