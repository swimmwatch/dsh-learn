// SearchModel.modelName in the local-search contract; not the artifact filename.
export const MODEL_ALIAS = 'Qwen3-Embedding-4B-Q4_K_M/1'

const VECTOR_LENGTH = 2_560
const CONTROL_TEXT_COUNT = 8
const CONTROL_TEXT_LENGTH = 700
const MILLISECONDS_PER_SECOND = 1_000

export type SearchModelSpeed = { readonly unit: 'search-text'; readonly seconds: number }
type BodyFailure = 'invalid-response' | 'model-mismatch'

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const isArray = (value: unknown): value is readonly unknown[] => Array.isArray(value)

export const SEARCH_MODEL_LOADING_STATUS = 503

/**
 * @param body The pinned server's pre-authentication 503 JSON envelope.
 * @returns Whether this is the documented transient reply, not another 503 failure.
 */
export function isSearchModelLoading(body: unknown): boolean {
  if (!isRecord(body) || !isRecord(body.error)) return false
  const { code, type, message } = body.error
  return (
    code === SEARCH_MODEL_LOADING_STATUS &&
    type === 'unavailable_error' &&
    message === 'Loading model'
  )
}

function isListEnvelope(
  body: unknown,
): body is Record<string, unknown> & { data: readonly unknown[] } {
  return isRecord(body) && body.object === 'list' && isArray(body.data)
}

/**
 * Uses only synthetic fragments, never learner material or the query instruction.
 * @returns The fixed-size control batch.
 */
export function searchModelControlTexts(): readonly string[] {
  const paragraph = 'A river carries rain from the hills toward a lake. Plants grow by its banks. '
  return Array.from({ length: CONTROL_TEXT_COUNT }, (_, index) => {
    const text = `Sample ${String(index + 1)}. ${paragraph.repeat(10)}`
    return text.slice(0, CONTROL_TEXT_LENGTH)
  })
}

/**
 * The pinned single-model server lists only the configured alias.
 * @param body The authenticated model listing.
 * @returns A safe reason, or no failure.
 */
export function checkSearchModelIdentity(body: unknown): BodyFailure | null {
  if (!isListEnvelope(body)) return 'invalid-response'
  if (body.data.length !== 1) return 'invalid-response'
  const [model] = body.data
  if (!isRecord(model) || model.object !== 'model' || typeof model.id !== 'string')
    return 'invalid-response'
  return model.id === MODEL_ALIAS ? null : 'model-mismatch'
}

const finiteVector = (value: unknown): boolean => {
  if (!isArray(value) || value.length !== VECTOR_LENGTH) return false
  // A hole is no more valid than a null component.
  for (const component of value)
    if (typeof component !== 'number' || !Number.isFinite(component)) return false
  return true
}

/**
 * Requires one full float vector at the corresponding index for each submitted fragment.
 * @param body The authenticated control-batch reply.
 * @returns A safe reason, or no failure.
 */
export function checkSearchModelVectors(body: unknown): BodyFailure | null {
  if (!isListEnvelope(body)) return 'invalid-response'
  if (typeof body.model !== 'string') return 'invalid-response'
  if (body.model !== MODEL_ALIAS) return 'model-mismatch'
  if (body.data.length !== CONTROL_TEXT_COUNT) return 'invalid-response'
  for (const [index, row] of body.data.entries()) {
    if (!isRecord(row) || row.object !== 'embedding' || row.index !== index)
      return 'invalid-response'
    if (!finiteVector(row.embedding)) return 'invalid-response'
  }
  return null
}

/**
 * Invalid readings mean no measurement, not a claim that the model ran instantly.
 * @param started Local monotonic milliseconds before submitting the batch.
 * @param ended Local monotonic milliseconds after reading the batch reply.
 * @returns Measured seconds per text, or no observation.
 */
export function searchModelSpeed(started: number, ended: number): SearchModelSpeed | null {
  if (started < 0) return null
  const seconds = (ended - started) / MILLISECONDS_PER_SECOND / CONTROL_TEXT_COUNT
  return Number.isFinite(seconds) && seconds > 0 ? { unit: 'search-text', seconds } : null
}
