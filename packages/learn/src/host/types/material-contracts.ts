import type { GapChoice, GapRef } from '../../shared/material-gap-decision.ts'
import type { MaterialGapReason } from '../../shared/material-gap-reasons.ts'
import type { CourseId, SourceLocator, SourceRef } from './references.ts'

export type { GapChoice, GapRef } from '../../shared/material-gap-decision.ts'

type MaterialId = SourceRef['materialId']
type MaterialKind = 'file' | 'link' | 'chat-text' | 'source-course'
type MaterialAddedBy = 'learner' | 'agent' | 'package-author'
type MaterialPurpose = 'basis' | 'fact-check'
type MaterialState = 'candidate' | 'approved' | 'recorded' | 'excluded'
type Completeness = 'full' | 'partial' | 'none'
type MaterialVersionRef = Pick<SourceRef, 'materialId' | 'materialVersion'>

export interface MaterialSourceInput {
  kind: MaterialKind
  location?: string
  text?: string
}

export type MaterialUnavailableReason =
  | 'not-found'
  | 'not-a-file'
  | 'access-denied'
  | 'scheme-not-allowed'
  | 'address-not-allowed'
  | 'too-large'
  | 'changed-while-reading'
  | 'unreachable'

export interface LearnMaterialWriteAddRequest {
  kind: 'add'
  courseId: CourseId
  source: MaterialSourceInput
  title?: string
  purpose: MaterialPurpose
  addedBy: Exclude<MaterialAddedBy, 'package-author'>
  transcriptOf?: MaterialId
}

export interface LearnMaterialWriteUpdateRequest {
  kind: 'update'
  courseId: CourseId
  materialId: MaterialId
  title?: string
  purpose?: MaterialPurpose
  excluded?: boolean
  packageTransfer?: 'allowed' | 'forbidden'
  transcriptOf?: MaterialId
}

export interface LearnMaterialReadListRequest {
  view: 'list'
  courseId: CourseId
  state?: MaterialState
  completeness?: Completeness
  addedBy?: MaterialAddedBy
  offset?: number
  limit?: number
}

export interface LearnMaterialReadTextRequest {
  view: 'text'
  courseId: CourseId
  materialId: MaterialId
  materialVersion?: number
  offset?: number
  limit?: number
}

export interface LearnMaterialDecideGapsRequest {
  kind: 'gaps'
  courseId: CourseId
  gaps?: GapRef[]
  materialIds?: MaterialId[]
}

export interface MaterialGapView {
  ref: GapRef
  locator: SourceLocator
  reason: MaterialGapReason
  remedy: string | null
  decision: GapChoice | null
}

interface MaterialVersionView {
  materialVersion: number
  state: 'received' | 'proposed' | 'current' | 'previous' | 'closed' | 'declined' | 'erased'
  origin: { address: string; readAt: string }
  copyState: 'full' | 'partial' | 'none'
  noCopyReason: string | null
  volume: { pages: number | null; durationSeconds: number | null; byteSize: number | null } | null
  completeness: Completeness
}

export interface MaterialView {
  materialId: MaterialId
  title: string
  kind: MaterialKind
  addedBy: MaterialAddedBy
  purpose: MaterialPurpose
  state: MaterialState
  completeness: Completeness
  gaps: MaterialGapView[]
  checkOriginalPlaces: SourceLocator[]
  gapsDecided: boolean
  currentVersion: number | null
  versions: MaterialVersionView[]
  packageTransfer: NonNullable<LearnMaterialWriteUpdateRequest['packageTransfer']> | 'undecided'
  packagedState: 'included' | 'external' | 'provided-by-recipient' | null
  transcriptOf: MaterialVersionRef | null
  addedAt: string
}
