import { exceedsCharacterLimit } from '../../../shared/input-limits.ts'
import { recordId } from '../../../shared/record-id.ts'
import type { LearnMaterialWriteAddRequest, MaterialView, ValidationIssue } from '../../types.ts'
import type { MaterialMetadata } from '../model/material-view.ts'
import {
  type AuthorizedMaterialSource,
  type MaterialAcquisition,
  type MaterialExtraction,
  materialTitleIssue,
  type MaterialWriteOutcome,
  MAX_MATERIAL_TITLE_CHARACTERS,
  preparePastedText,
} from './material-ports.ts'

type Invalid = { kind: 'invalid-input'; issues: readonly ValidationIssue[] }
type NotFound = { kind: 'entity-not-found'; entity: 'course' | 'material'; id: string }
type Failure =
  | Exclude<MaterialWriteOutcome<never>, { kind: 'acknowledged' }>
  | Extract<MaterialAcquisition, { kind: 'material-unavailable' }>
  | NotFound
  | Invalid

export type PreparedMaterial = Readonly<{
  source: AuthorizedMaterialSource
  extraction: MaterialExtraction
  documentTitle?: string
  mediaType?: string
  pages?: number | null
  learnerSupplied?: true
  partialCopy?: boolean
  // Only for a partial copy: a replay of the entire independently received source, not a digest.
  openCompleteSource?: () => AsyncIterable<Uint8Array>
}>

type MaterialBasis = {
  title: string
  kind: MaterialView['kind']
  addedBy: LearnMaterialWriteAddRequest['addedBy']
  purpose: MaterialView['purpose']
  storedState: MaterialMetadata['storedState']
}
type StagedMaterial = {
  publish(metadata: MaterialBasis): Promise<MaterialWriteOutcome<MaterialView> | Failure>
}
const staged = { kind: 'staged' } as const
type Stage = (prepared: PreparedMaterial) => Promise<typeof staged | NotFound | Invalid>
export type PrepareMaterial = (
  stage: Stage,
  signal: AbortSignal,
  location: string,
) => Promise<typeof staged | Failure>

type MaterialWriteScope = {
  stage(
    prepared: PreparedMaterial,
    transcriptOf: string | undefined,
  ): Promise<StagedMaterial | NotFound | Invalid>
}
export type MaterialPublication = {
  within(
    courseId: string,
    operation: (
      scope: MaterialWriteScope,
      signal: AbortSignal,
    ) => Promise<MaterialWriteOutcome<MaterialView> | Failure>,
    signal?: AbortSignal,
  ): Promise<MaterialWriteOutcome<MaterialView> | Failure>
}

const MAX_LOCATION = 4_096
const invalid = (
  path: string,
  reason: ValidationIssue['reason'],
  limit: number | null = null,
): Invalid => ({ kind: 'invalid-input', issues: [{ path: `request.${path}`, reason, limit }] })

function validateLocation({ source, title }: LearnMaterialWriteAddRequest) {
  if (source.text !== undefined) return invalid('source.text', 'not-allowed-together')
  if (source.location === undefined) return invalid('source.location', 'required')
  if (source.location.trim() === '') return invalid('source.location', 'empty')
  if (exceedsCharacterLimit(source.location, MAX_LOCATION))
    return invalid('source.location', 'too-long', MAX_LOCATION)
  return materialTitleIssue(title) ?? ({ kind: 'located', location: source.location } as const)
}

function validateAdd(request: LearnMaterialWriteAddRequest) {
  if (!recordId.safeParse(request.courseId).success) return invalid('courseId', 'format')
  if (!['basis', 'fact-check'].includes(request.purpose)) return invalid('purpose', 'unknown-value')
  if (!['learner', 'agent'].includes(request.addedBy)) return invalid('addedBy', 'unknown-value')
  if (request.transcriptOf !== undefined) {
    if (!recordId.safeParse(request.transcriptOf).success)
      return invalid('transcriptOf', 'unknown-value')
  }
  switch (request.source.kind) {
    case 'chat-text':
      return preparePastedText(request)
    case 'file':
    case 'link':
    case 'source-course':
      return validateLocation(request)
    default:
      return invalid('source.kind', 'unknown-value')
  }
}

function matchesPreparation(
  request: LearnMaterialWriteAddRequest,
  { source, extraction }: PreparedMaterial,
) {
  if (source.kind !== request.source.kind) return false
  if (extraction.fragments.length === 0 && extraction.gaps.length === 0) return false
  // The checked file capability carries a safe display name, not the original request path.
  if ('sourceLocation' in source) return true
  return source.kind === 'chat-text'
    ? source.text === request.source.text
    : source.address === request.source.location
}

function safeTitle({ source, documentTitle }: PreparedMaterial) {
  const fallback = {
    file: 'Файл',
    link: 'Ссылка',
    'chat-text': 'Текст из чата',
    'source-course': 'Исходный курс',
  }
  // Titles supplied by the extractor are labels, not fallback excerpts or locations.
  const fileLabel =
    source.kind === 'file' && !/[\\/:]/u.test(source.address) ? source.address : null
  const label = documentTitle?.trim() || fileLabel || fallback[source.kind]
  return Array.from(label).slice(0, MAX_MATERIAL_TITLE_CHARACTERS).join('')
}

/**
 * Never commit inside the checked acquisition callback: a failed staging scope must not turn a
 * committed material into a refusal. Hold the existing course queue through both phases.
 * @param publication The narrow course write port of the selected profile.
 * @param request Typed add fields; source authorization is not inferred from them.
 * @param prepare Scoped producer of authorized source and ready extraction (non-chat inputs).
 * @param signal The calling tool's cancellation lifetime.
 * @returns Classified acknowledgement with safe metadata, or the exact refusal.
 */
export async function addMaterial(
  publication: MaterialPublication,
  request: LearnMaterialWriteAddRequest,
  prepare?: PrepareMaterial,
  signal?: AbortSignal,
) {
  const validated = validateAdd(request)
  if (validated.kind === 'invalid-input') return validated
  return publication.within(
    request.courseId,
    async (scope, active) => {
      let publish: (() => Promise<MaterialWriteOutcome<MaterialView> | Failure>) | undefined
      let called = false
      async function stage(prepared: PreparedMaterial) {
        if (called) return invalid('source', 'unknown-value')
        called = true
        if (!matchesPreparation(request, prepared)) return invalid('source', 'unknown-value')
        const readied = await scope.stage(prepared, request.transcriptOf)
        if (!('publish' in readied)) return readied
        const { source, purpose } = request
        const addedBy = prepared.learnerSupplied ? 'learner' : request.addedBy
        const storedState =
          addedBy === 'agent' && purpose === 'fact-check' ? 'recorded' : 'candidate'
        const metadata = {
          title: request.title ?? safeTitle(prepared),
          kind: source.kind,
          addedBy,
          purpose,
          storedState,
        } as const
        publish = () => readied.publish(metadata)
        return staged
      }
      const outcome =
        validated.kind === 'prepared'
          ? await stage(validated)
          : await prepare?.(stage, active, validated.location)
      if (!outcome) return invalid('source', 'required')
      if (outcome.kind !== 'staged') return outcome
      return publish ? publish() : invalid('source', 'required')
    },
    signal,
  )
}
