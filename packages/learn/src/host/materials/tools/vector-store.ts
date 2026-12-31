import type {
  ExpectedPoints,
  IndexAddress,
  IndexPoint,
  ObservedPoints,
  PointReadback,
  RankBasis,
  RankedPoint,
  RankPartition,
  ReusedPoint,
  VectorPoint,
} from '../model/vector-store.ts'
import type { localSearchResponse } from './native-local-search-command.ts'

export type IndexReply = ReturnType<typeof localSearchResponse>
export type IndexRequest = {
  method: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH'
  path: string
  body?: object
}
export type PointObservation = { kind: 'absent' } | { kind: 'present'; points: ObservedPoints }
export type RankStrategy = 'planned' | 'require-exact'
export type RankProof = 'bounded' | 'exact'
export type IndexSetup =
  | { kind: 'ready'; profile?: 'configured' | 'legacy-unchanged' }
  | {
      kind: 'pending'
      request: IndexRequest
      observe(reply: IndexReply): IndexSetup | BlockedIndexSetup | undefined
      reobserveAfterDispatch?: () => IndexSetup
    }
export type IndexSetupAdmission = { operationId: string; mayResumeUnused: boolean }
export type BlockedIndexSetup = {
  kind: 'blocked'
  reason: 'config-conflict' | 'index-missing' | 'index-conflict'
}
export type StoreQualification =
  | { kind: 'ready' }
  | {
      kind: 'pending'
      access: 'anonymous' | 'authenticated'
      request: IndexRequest
      observe(reply: IndexReply): StoreQualification | undefined
    }
export type WriteEvidence = 'completed' | 'refused' | 'insufficient-storage'
export type IndexPublication = {
  request: IndexRequest
  envelopeBytes: number
  body(points: VectorPoint[]): object
  observe(reply: IndexReply, written: number): WriteEvidence | undefined
}
export type IndexDeletionWire = Pick<
  VectorStore,
  | 'collection'
  | 'indexPath'
  | 'membership'
  | 'deleteIndex'
  | 'absence'
  | 'observeAbsence'
  | 'observeWitness'
>

/** Prepare and verify native index evidence, never dispatch or acquire authority. */
export interface VectorStore {
  collection(address: IndexAddress): string
  membershipWindow(ids: readonly string[], offset: number): string[]
  membership(address: IndexAddress, ids: string[]): IndexRequest & { body: object }
  observeMembership(
    reply: IndexReply,
    address: IndexAddress,
    ids: string[],
    expected: ExpectedPoints,
  ): PointObservation | undefined
  readbackWindow(points: PointReadback[], offset: number): PointReadback[]
  observeReadback(reply: IndexReply, points: PointReadback[]): boolean
  count(address: IndexAddress, batchId?: string): IndexRequest & { body: object }
  observeCount(reply: IndexReply): number | undefined
  verifyVectors(address: IndexAddress): IndexRequest
  observeVectors(reply: IndexReply): boolean
  partitions(basis: RankBasis): RankPartition[]
  rank(
    partition: RankPartition,
    excluded: string[],
    vector?: number[],
    strategy?: RankStrategy,
  ): IndexRequest & { body: object; limit: number; proof: RankProof }
  rankWindowLimit: number
  observeRank(reply: IndexReply, partition: RankPartition, limit: number): RankedPoint[] | undefined
  prepareIndex(address: IndexAddress, admission: IndexSetupAdmission): IndexSetup
  qualify(
    previewId: string,
    controlVector: number[],
  ): Extract<StoreQualification, { kind: 'pending' }>
  publication(
    address: IndexAddress,
    reused: ReusedPoint[],
    obsolete: IndexPoint[],
    newVectors: boolean,
  ): IndexPublication
  bodyBytes(used: number, point?: object, first?: boolean): number | undefined
  bodyLimit: number
  deleteIndex(address: IndexAddress): IndexRequest
  absence(address: IndexAddress): IndexRequest
  observeAbsence(reply: IndexReply): boolean
  observeWitness(reply: IndexReply, point: { id: string; payload: object }): boolean
  indexPath(path: string): IndexAddress | undefined
}
