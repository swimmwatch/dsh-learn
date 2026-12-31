import { createHash } from 'node:crypto'
import { isDeepStrictEqual } from 'node:util'

import type { FragmentKind } from '../../../shared/source-reference.ts'
import type { SourceLocator } from '../../types.ts'
import type { BuildPart, BuildSource, KnowledgeBase, SearchModel } from './knowledge-base.ts'

type Fragment = {
  locator: SourceLocator
  fragmentKind: FragmentKind
  processingKind: string | null
  position: number
  text: string
}
type Source = BuildSource & { fragments: readonly Fragment[] }
const MAX_INDEX_CHARACTERS = 700
const QWEN_PREPARATION_ONE = {
  processorId: 'qwen-embedding',
  location: 'local',
  modelName: 'Qwen3-Embedding-4B-Q4_K_M/1',
} as const
export const selectedLocalSearchModel = (): SearchModel => QWEN_PREPARATION_ONE
export const supportsHistoricalLocalSearch = (model: SearchModel) =>
  isDeepStrictEqual(model, QWEN_PREPARATION_ONE)
const hash = (value: string) => createHash('sha256').update(value).digest('hex')
const collectionPrefix = 'dsh_learn__'
export const localCollection = ({
  courseId,
  baseNumber,
}: Pick<KnowledgeBase, 'courseId' | 'baseNumber'>) =>
  `${collectionPrefix}${courseId}__${String(baseNumber)}`

/**
 * @param collection Name from a literal native collection address.
 * @returns The exact candidate record slot when its name round-trips without aliases.
 */
export function localCollectionSlot(collection: string) {
  if (!collection.startsWith(collectionPrefix)) return
  const [courseId, ordinal] = collection.slice(collectionPrefix.length).split('__')
  const baseNumber = Number(ordinal)
  if (!courseId || !Number.isSafeInteger(baseNumber) || baseNumber < 1) return
  const address = { courseId, baseNumber }
  if (localCollection(address) === collection) return address
}

function pointId(identity: unknown) {
  // Hash-based UUIDv8: the variant/version digits are fixed, not part of the content hash.
  const hex = hash(JSON.stringify(identity))
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-8${hex.slice(13, 16)}-8${hex.slice(17, 20)}-${hex.slice(20, 32)}`
}

function fragmentIdentity({ locator: { kind, label, start, end } }: Fragment, textHash: string) {
  return JSON.stringify([kind, label, start, end, textHash])
}

function splitEnd(chars: string[], start: number) {
  const hardEnd = Math.min(start + MAX_INDEX_CHARACTERS, chars.length)
  if (hardEnd === chars.length) return hardEnd
  for (let end = hardEnd; end > start; end--) {
    const last = chars[end - 1]
    if (last === '\n') return end
    // hardEnd precedes the final character, so both sides of this break exist.
    if (/^[.!?…。！？]\s$/u.test([last, chars[end]].join(''))) return end
  }
  return hardEnd
}

function matches(part: BuildPart, source: Source) {
  const { resultNumber, last } = part.fragmentRange
  return (
    isDeepStrictEqual(source.version, part.version) &&
    resultNumber === source.resultNumber &&
    source.fragmentCount === source.fragments.length &&
    last < source.fragmentCount
  )
}

/**
 * Split on Unicode character offsets without changing or overlapping the stored fragment.
 * @param fragment The whole stored text.
 * @returns Exact nonoverlapping spans of the whole stored fragment.
 */
function indexSpans(fragment: Fragment) {
  const chars = Array.from(fragment.text)
  if (!chars.length) return
  const spans = []
  for (let textStart = 0; textStart < chars.length;) {
    const textEnd = splitEnd(chars, textStart)
    spans.push({ textStart, textEnd, text: chars.slice(textStart, textEnd).join('') })
    textStart = textEnd
  }
  return spans
}

/**
 * Number occurrences across the original result, including fragments before a requested range.
 * @param source The verified result for this synchronous projection only.
 * @returns A reusable prefix reader that never lets a damaged later position invalidate an earlier range.
 */
function bindFragmentIdentities(source: Source) {
  const seen = new Map<string, number>()
  const prefix: { fragment: Fragment; textHash: string; place: string; occurrence: number }[] = []
  return (last: number) => {
    while (prefix.length <= last) {
      const position = prefix.length
      const fragment = source.fragments[position]
      if (fragment?.position !== position) return
      const textHash = hash(fragment.text)
      const place = fragmentIdentity(fragment, textHash)
      const occurrence = seen.get(place) ?? 0
      seen.set(place, occurrence + 1)
      prefix.push({ fragment, textHash, place, occurrence })
    }
    return prefix
  }
}

/**
 * Share only the pure identity prefix among ranges of this exact verified result, never authority.
 * @param source Whole fragments in original confirmed order for one synchronous projection.
 * @returns A portion preparer that still checks each admitted version and range.
 */
export function bindLocalPortions(source: Source) {
  const identities = bindFragmentIdentities(source)
  const { materialId, materialVersion } = source.version
  const versionKey = `${materialId}/${String(materialVersion)}`
  return (base: KnowledgeBase, part: BuildPart) => {
    if (!matches(part, source)) return
    const { courseId, baseNumber, operationId } = base
    const { first, last, resultNumber } = part.fragmentRange
    const prefix = identities(last)
    if (!prefix) return
    const batchId = `${operationId}/${part.partId}`
    const passages = []
    const range = prefix.slice(Math.max(0, Math.ceil(first)), Math.max(0, last + 1))
    for (const { fragment, textHash, place, occurrence } of range) {
      const { position } = fragment
      const fragmentKey = hash(JSON.stringify([versionKey, place, occurrence]))
      const spans = indexSpans(fragment)
      if (!spans) return
      const provenance = {
        courseId,
        baseNumber,
        materialId,
        materialVersion,
        versionKey,
        resultNumber,
        position,
        fragmentKey,
        fragmentKind: fragment.fragmentKind,
        processingKind: fragment.processingKind,
        textChecksum: `sha256:${textHash}`,
        batchId,
      }
      for (const { textStart, textEnd, text } of spans) {
        passages.push({
          text,
          point: {
            id: pointId([courseId, baseNumber, fragmentKey, textStart]),
            payload: { ...provenance, textStart, textEnd },
          },
        })
      }
    }
    return {
      collection: localCollection(base),
      passages: passages.map(({ text, point }) => ({
        text,
        point: { id: point.id, payload: { ...point.payload, batchSize: passages.length } },
      })),
    }
  }
}

/**
 * @param base The admitted course/base, not a caller-supplied collection name.
 * @param part Exact numbered range of the admitted build.
 * @param source Whole fragments in their original confirmed order.
 * @returns Exact passage inputs and text-free points, or no bounded portion for those pins.
 */
export function prepareLocalPortion(
  base: KnowledgeBase,
  part: BuildPart,
  source: Source | undefined,
) {
  if (source) return bindLocalPortions(source)(base, part)
}
