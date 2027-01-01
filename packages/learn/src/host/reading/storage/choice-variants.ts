import { randomInt, randomUUID } from 'node:crypto'

import { selectShownChoiceIds } from '../../practice/index.ts'
import { classifyRecord } from '../../storage/record-envelope.ts'
import { recordReadReason } from '../../storage/record-read-errors.ts'
import type { RecordDiagnosticSink } from '../../storage/record-reader.ts'
import {
  type createRecordWriter,
  isRecordPutSettled,
  requireSettledChoiceEdition,
} from '../../storage/record-writer.ts'
import type { CourseChangeEligibility } from '../../storage/startup-recovery.ts'
import { storageUnavailable, StoreError } from '../../storage/store-error.ts'
import { readConfirmed } from '../../storage/store-write-errors.ts'
import type { ChoiceVariantView } from '../../types.ts'
import {
  type ChoiceEdition,
  choiceSelectionInput,
  provesChoiceVariant,
} from '../model/choice-exercise.ts'
import type { ChoiceVariantPorts, DraftAddress } from '../service/save-draft.ts'
import { choiceVariantKey } from './condition-variant-record.ts'
import { courseContract } from './course-inventory.ts'
import { draftKey } from './fixture-exercise-records.ts'

const table = 'condition_variants'
const contract = courseContract(table)
type Variant = NonNullable<ReturnType<typeof contract.parse>>
type Writer = Pick<ReturnType<typeof createRecordWriter>, 'requireCourseMutation' | 'write'>
type Store = {
  table(name: typeof table): { get(key: string): unknown; entries(): Iterable<[string, unknown]> }
}
const prefix = ({ courseId, stepId, stepVersion }: DraftAddress) =>
  `${draftKey(courseId, stepId, stepVersion)}/`

function badVariant(
  { stepId, stepVersion }: DraftAddress,
  reason: 'record-newer' | 'record-damaged',
) {
  return new StoreError(
    {
      kind: 'content-unavailable',
      entity: 'step-version',
      id: `${stepId}/${String(stepVersion)}`,
      reason,
    },
    'Условие задания недоступно.',
  )
}

function variantView({ variantId, values, orders }: Variant): ChoiceVariantView {
  return { variantId, values, orders }
}

/**
 * Both reading and reset use the same immutable record owner. Neither takes a second course scope.
 * @param store The original native opening (also the acknowledgement identity).
 * @param writer The opening's observed and generation-fenced writer.
 * @param eligibility Recovery and deletion admission for writes in the held scope.
 * @param report Metadata-only diagnostics.
 * @returns Variant selection, exact address read and separately acknowledged issuance.
 */
export function bindChoiceVariants(
  store: Store,
  writer: Writer,
  eligibility: CourseChangeEligibility,
  report: RecordDiagnosticSink,
): ChoiceVariantPorts {
  const rows = store.table(table)
  function decode(address: DraftAddress, key: string, raw: unknown) {
    const record = classifyRecord(key, raw, contract)
    if (record.kind === 'readable') return record.data
    report({ table, key, problem: record.problem })
    throw badVariant(address, recordReadReason(record.problem))
  }
  function latest(address: DraftAddress) {
    const editionPrefix = prefix(address)
    requireSettledChoiceEdition(store, editionPrefix)
    const entries = readConfirmed(() => [...rows.entries()])
    let newest: Variant | undefined
    for (const [key, raw] of entries) {
      if (!key.startsWith(editionPrefix)) continue
      const candidate = decode(address, key, raw)
      if (
        !newest ||
        candidate.createdAt > newest.createdAt ||
        (candidate.createdAt === newest.createdAt && candidate.variantId > newest.variantId)
      )
        newest = candidate
    }
    return newest
  }

  function checked(address: DraftAddress, edition: ChoiceEdition, data: Variant | undefined) {
    if (!data) return
    const view = variantView(data)
    if (!provesChoiceVariant(edition, view)) throw badVariant(address, 'record-damaged')
    return view
  }

  return {
    latest: (address, edition) => checked(address, edition, latest(address)),
    exact(address, edition, variantId) {
      const key = choiceVariantKey({ ...address, variantId })
      if (!isRecordPutSettled(store, table, key))
        throw storageUnavailable('read-failed', 'Хранилище недоступно.')
      const raw = readConfirmed(() => rows.get(key))
      if (raw !== undefined) return checked(address, edition, decode(address, key, raw))
    },
    /**
     * A new immutable slot follows all earlier issuance, even when the clock did not advance.
     * @param address The proved step version on which this condition depends.
     * @param edition The authored choice and its exact private check.
     * @param signal Bounds native dispatch to the held write scope.
     * @returns Only an acknowledged public condition variant.
     */
    async issue(address, edition, signal) {
      const { courseId, stepId, stepVersion } = address
      writer.requireCourseMutation(courseId)
      if (!eligibility.canChangeCourse(courseId))
        throw storageUnavailable('not-open', 'Запись недоступна.')
      const previous = latest(address)
      const selection = choiceSelectionInput(edition)
      const entropy = Array.from(
        { length: 2 * selection.optionIds.length },
        () => randomInt(2 ** 32) / 2 ** 32,
      )
      let itemIds: string[]
      try {
        itemIds = [...selectShownChoiceIds(selection, entropy)]
      } catch (error) {
        if (!(error instanceof RangeError)) throw error
        throw badVariant(address, 'record-damaged')
      }
      const createdAt = new Date(
        Math.max(Date.now(), previous ? Date.parse(previous.createdAt) + 1 : 0),
      ).toISOString()
      const variantId = randomUUID()
      const data: Variant = {
        courseId,
        stepId,
        stepVersion,
        variantId,
        values: [],
        orders: [{ list: 'options', gapId: null, itemIds }],
        createdAt,
      }
      const key = choiceVariantKey(data)
      if (readConfirmed(() => rows.get(key)) !== undefined)
        throw new TypeError('Condition variant address already occupied')
      const owner = `${courseId}/${stepId}`
      if (
        await writer.write({
          table,
          key,
          courseId,
          value: { v: contract.version, owner, data },
          contract,
          signal,
        })
      )
        return variantView(data)
      signal.throwIfAborted()
      throw storageUnavailable('not-open', 'Запись недоступна.')
    },
  }
}
