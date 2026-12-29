import type { RecordReadReason } from '../../../shared/course-read-errors.ts'
import { exceedsCharacterLimit } from '../../../shared/input-limits.ts'
import type {
  GapChoice,
  LearnMaterialWriteAddRequest,
  MaterialGapView,
  MaterialSourceInput,
  MaterialUnavailableReason,
  MaterialView,
  StorageUnavailableReason,
  ValidationIssue,
} from '../../types.ts'
import { type MaterialExtraction, pastedFragments } from '../model/ready-fragments.ts'
import type { SourceFragment } from '../model/source-fragment.ts'
import type { ResultPin } from './source.ts'

export type { MaterialExtraction } from '../model/ready-fragments.ts'

const MAX_PASTED_CHARACTERS = 200_000
export const MAX_MATERIAL_TITLE_CHARACTERS = 200

type PastedSource = Readonly<{ kind: 'chat-text'; text: string }>
type InvalidMaterialInput = Readonly<{ kind: 'invalid-input'; issues: readonly ValidationIssue[] }>
export type AuthorizedMaterialFile = Readonly<{
  kind: 'file'
  address: string
  sourceLocation: string // Canonical native path, for private metadata only; never reopen it.
  mediaType: null
  open: () => AsyncIterable<Uint8Array>
}>
// Only acquisition supplies the opener, from a confirmed copy, never a request path or URL.
export type AuthorizedMaterialSource =
  | PastedSource
  | AuthorizedMaterialFile
  | Readonly<Omit<AuthorizedMaterialFile, 'kind'> & { kind: 'source-course' }>
  | Readonly<{
      kind: Exclude<MaterialSourceInput['kind'], 'chat-text' | 'file'>
      address: string
      mediaType: string | null
      open: (() => AsyncIterable<Uint8Array>) | null
    }>

export type MaterialAcquisition =
  | Readonly<{ kind: 'acquired'; source: AuthorizedMaterialSource }>
  | Readonly<{ kind: 'material-unavailable'; reason: MaterialUnavailableReason }>

export type MaterialSnapshot =
  | Readonly<{ kind: 'readable'; items: readonly Readonly<MaterialView>[] }>
  | Readonly<{ kind: 'unreadable'; reason: 'missing' | RecordReadReason }>

type StoredTextFragment = Readonly<
  Omit<SourceFragment, 'locator'> & {
    locator: Readonly<SourceFragment['locator']>
    recognised: boolean
    checkOriginal: boolean
  }
>

export type MaterialTextSnapshot = Readonly<
  ResultPin & {
    title: string
    fragments: readonly StoredTextFragment[]
    gaps: readonly MaterialGapView[]
  }
>

export type MaterialWriteOutcome<T> =
  | Readonly<{ kind: 'acknowledged'; value: T }>
  | Readonly<{ kind: 'write-failed'; reason: 'disk-full' | 'backend-error' }>
  | Readonly<{ kind: 'storage-unavailable'; reason: StorageUnavailableReason }>
  | Readonly<{ kind: 'ABORTED' | 'TOOL_OUTCOME_UNKNOWN' }>

export type CurrentMaterialRecipient =
  | Readonly<{ kind: 'local' | 'unknown'; label: string | null }>
  | Readonly<{ kind: 'external'; modelProvider: string; label: string | null }>

export type MaterialConsentEvidence = Readonly<{
  purpose: 'material-processing'
  modelProvider: string
  data: string
  state: 'current' | 'expired' | 'revoked'
}>

export type ShownGapSet = Readonly<{
  gaps: readonly Readonly<MaterialGapView>[]
  affectedTopics: readonly string[]
  choices: readonly GapChoice[]
}>

export type GapQuestionOutcome =
  | Readonly<{ kind: 'selected'; questionId: string; choice: GapChoice }>
  | Readonly<{ kind: 'no-answer'; learnerText?: string }>
  | Readonly<{
      kind: 'confirmation-unavailable'
      reason: 'no-answerer' | 'no-live-agent' | 'subagent'
    }>
  | Readonly<{ kind: 'aborted' }>

type PreparedPastedText = Readonly<{
  kind: 'prepared'
  source: PastedSource
  extraction: MaterialExtraction
}>

const invalid = (path: string, reason: ValidationIssue['reason'], limit: number | null = null) =>
  ({ kind: 'invalid-input', issues: [{ path, reason, limit }] }) as const

/**
 * @param title The typed optional explicit title.
 * @returns The common explicit-title issue, after source-specific validation.
 */
export function materialTitleIssue(title: string | undefined) {
  if (title === undefined) return null
  if (title.trim() === '') return invalid('request.title', 'empty')
  if (exceedsCharacterLimit(title, MAX_MATERIAL_TITLE_CHARACTERS)) {
    return invalid('request.title', 'too-long', MAX_MATERIAL_TITLE_CHARACTERS)
  }
  return null
}

/**
 * Prepare only the text already supplied in chat, never evidence of another source's access.
 * @param request Typed material addition from the service boundary.
 * @returns An unmodified input and its read-only extraction, or the first invalid field.
 */
export function preparePastedText(
  request: LearnMaterialWriteAddRequest,
): PreparedPastedText | InvalidMaterialInput {
  const { source, title, transcriptOf } = request
  if (source.kind !== 'chat-text') return invalid('request.source.kind', 'unknown-value')
  if (source.location !== undefined)
    return invalid('request.source.location', 'not-allowed-together')
  if (source.text === undefined) return invalid('request.source.text', 'required')
  if (source.text.trim() === '') return invalid('request.source.text', 'empty')
  if (exceedsCharacterLimit(source.text, MAX_PASTED_CHARACTERS)) {
    return invalid('request.source.text', 'too-long', MAX_PASTED_CHARACTERS)
  }
  if (transcriptOf !== undefined) return invalid('request.transcriptOf', 'unknown-value')
  const issue = materialTitleIssue(title)
  if (issue) return issue
  return {
    kind: 'prepared',
    source: { kind: 'chat-text', text: source.text },
    extraction: { fragments: pastedFragments(source.text), gaps: [] },
  }
}
