import type { FragmentKind } from '../../../shared/source-reference.ts'
import type { BuildPart, KnowledgeBase } from './knowledge-base.ts'
import type { prepareLocalPortion } from './local-portion.ts'

export type IndexAddress = Pick<KnowledgeBase, 'courseId' | 'baseNumber'>
export type IndexPoint = NonNullable<
  ReturnType<typeof prepareLocalPortion>
>['passages'][number]['point']
export type ObservedPoints = ReadonlyMap<string, IndexPoint['payload']>
export type ReusedPoint = {
  id: string
  before: IndexPoint['payload']
  after: IndexPoint['payload']
}
export type VectorPoint = IndexPoint & { vector: number[] }
export type PointReadback = { id: string; payload: IndexPoint['payload'] | null }
export type ExpectedPoints = ReadonlyMap<string, readonly IndexPoint['payload'][]>
export type IndexedPortion = BuildPart['fragmentRange'] & { versionKey: string; batchId: string }
export type RankCandidate = { point: IndexPoint; portion: IndexedPortion }
export type RankBasis = {
  address: IndexAddress
  candidates: readonly RankCandidate[]
  kind: FragmentKind | undefined
}
export type RankPartition = Omit<RankBasis, 'candidates'> & {
  candidates: readonly RankCandidate[]
  ids: ReadonlySet<string>
  count: number
}
export type RankedPoint = { key: string; id: string; score: number; payload: IndexPoint['payload'] }
