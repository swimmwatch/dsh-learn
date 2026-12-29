import { z } from 'zod'

import {
  containsBirthDate,
  CONTEXT_FACT_KEYS,
  CONTEXT_TEXT_KEYS,
  MAX_FACT_TEXT,
  MAX_FACT_VALUES,
} from '../../shared/learner-facts.ts'
import { PRACTICE_CHOICES } from '../../shared/practice-choice.ts'
import {
  profileKey,
  recordChecksum,
  recordCounter,
  recordId,
  recordLanguageTag,
  recordTimestamp,
} from './record-formats.ts'

export const contextFactKey = z.enum(CONTEXT_FACT_KEYS)

const processingPartNames = ['documents', 'speech', 'search-model', 'vector-store'] as const
const processingSpeed = z.strictObject({
  unit: z.enum(['scanned-page', 'text-page', 'media-second', 'search-text']),
  seconds: z.number().nonnegative(),
})
const processingPart = z.strictObject({
  part: z.enum(processingPartNames),
  installation: z.enum(['native', 'container']).nullable(),
  state: z.enum(['not-supplied', 'missing', 'installing', 'ready', 'failed', 'unavailable']),
  version: z.string().min(1).nullable(),
  modelName: z.string().min(1).nullable(),
  sizeBytes: recordCounter.nullable(),
  downloadedBytes: recordCounter.nullable(),
  speed: z.array(processingSpeed),
  missingRequirements: z.array(z.string().min(1)),
  reason: z.string().min(1).nullable(),
})
const processingParts = z.array(processingPart).refine((parts) => {
  const expected = processingPartNames.length
  const distinct = new Set(parts.map(({ part }) => part))
  return parts.length === expected && distinct.size === expected
})
const operationAuthority = {
  operationId: recordId,
  confirmationId: recordId,
  basisChecksum: recordChecksum,
}
// Names are relative to the already-proved placement, never absolute paths or archive traversal.
const placementName = z
  .string()
  .regex(/^[\w.+-]*[\w+-]$/u)
  .refine((name) => !/^(?:con|prn|aux|nul|com\d|lpt\d)(?:\.|$)/iu.test(name))
const unsignedDecimal = z.string().regex(/^(?:0|[1-9]\d*)$/u)
const fileIdentity = z.strictObject({
  device: unsignedDecimal,
  inode: z.string().regex(/^[1-9]\d*$/u),
  birthtimeNs: unsignedDecimal,
})
const ownedAsset = z.strictObject({
  name: placementName,
  identity: fileIdentity,
  // Digest of the bytes or the complete canonical member/identity/content manifest, not just a pin.
  checksum: recordChecksum,
})
const assetProofs = z.strictObject({
  'vector-store': ownedAsset.optional(),
  'search-model': ownedAsset.optional(),
  'search-weights': ownedAsset.optional(),
})
const versions = z.strictObject({
  vectorStore: placementName,
  searchModel: placementName,
  weights: placementName,
})
const serving = z.strictObject({
  slot: placementName,
  state: z.enum(['ready', 'partially-ready']),
  versions,
})
const placement = {
  installation: z.enum(['native', 'container']),
  versions,
  assets: assetProofs,
}
const pendingUpdate = z
  .strictObject({
    ...operationAuthority,
    ...placement,
    kind: z.literal('update'),
    previous: serving,
    nextSlot: placementName,
  })
  .refine(({ previous, nextSlot }) => previous.slot.toLowerCase() !== nextSlot.toLowerCase())
const retirement = z.strictObject({
  // The paths are relative to an owned processing root. Reopen must verify every identity again.
  files: z.array(
    z.strictObject({
      segments: z.array(placementName).min(1),
      kind: z.enum(['file', 'directory', 'parent']),
      identity: fileIdentity,
    }),
  ),
  // These are exact journal slots, not live process identities/handles or Docker tags.
  processSlots: z.array(placementName),
  images: z.array(z.strictObject({ id: recordChecksum, digest: recordChecksum })),
})
const pendingProcessingChange = z.union([
  z.strictObject({
    ...operationAuthority,
    ...placement,
    kind: z.literal('install'),
    slot: placementName,
  }),
  z.strictObject({
    ...operationAuthority,
    ...placement,
    kind: z.literal('restore'),
    slot: placementName,
    previousState: z.enum(['ready', 'partially-ready', 'unavailable']),
    previousParts: processingParts,
  }),
  pendingUpdate,
  z.strictObject({ ...operationAuthority, kind: z.literal('remove'), retirement }),
])
const ownedPlacement = z.strictObject({
  ...placement,
  slot: placementName,
})
const processingEnvironment = z.strictObject({
  state: z.enum([
    'not-installed',
    'installing',
    'stopped',
    'ready',
    'partially-ready',
    'unavailable',
    'updating',
    'removing',
  ]),
  choice: z.enum(['undecided', 'accepted', 'declined']),
  parts: processingParts,
  pendingChange: pendingProcessingChange.nullable(),
  checkedAt: recordTimestamp,
  // A published release retains its exact placement even after the deciding operation clears.
  ownedPlacement: ownedPlacement.optional(),
})

/**
 * @param key The occupied native record address.
 * @param value Untrusted persisted data.
 * @returns The exact profile record; projections and runtime handles are not persisted.
 */
export function parseProcessingEnvironmentRecord(key: string, value: unknown) {
  const parsed = processingEnvironment.safeParse(value).data
  if (key === profileKey) return parsed
}

parseProcessingEnvironmentRecord.recordSchema = processingEnvironment

const text = z
  .strictObject({
    key: z.enum(CONTEXT_TEXT_KEYS),
    text: z.string().min(1).max(MAX_FACT_TEXT),
    updatedAt: recordTimestamp,
  })
  .refine((fact) => fact.key !== 'age' || !containsBirthDate(fact.text))
const language = z.strictObject({
  key: z.literal('explanation-language'),
  language: recordLanguageTag,
  updatedAt: recordTimestamp,
})
const reading = z.strictObject({
  key: z.literal('reading-languages'),
  languages: z
    .array(recordLanguageTag)
    .min(1)
    .max(MAX_FACT_VALUES)
    .refine((tags) => new Set(tags.map((tag) => tag.toLowerCase())).size === tags.length),
  updatedAt: recordTimestamp,
})
const formatNames = z.array(z.string().min(1)).max(MAX_FACT_VALUES)
const formats = z.strictObject({
  key: z.literal('format-limits'),
  limits: z
    .strictObject({ impossible: formatNames, inconvenient: formatNames })
    .refine((limits) => {
      const { impossible, inconvenient } = limits
      if (!impossible.length && !inconvenient.length) return false
      const blocked = new Set(impossible)
      return inconvenient.every((name) => !blocked.has(name))
    }),
  updatedAt: recordTimestamp,
})
const learnerContext = z.strictObject({
  facts: z
    .array(z.union([text, language, reading, formats]))
    .max(CONTEXT_FACT_KEYS.length)
    .refine((facts) => new Set(facts.map((fact) => fact.key)).size === facts.length),
  updatedAt: recordTimestamp,
})

/**
 * @param key The stored singleton address.
 * @param value Untrusted persisted data.
 * @returns Dated shared facts without defaults or coercion.
 */
export function parseLearnerContextRecord(key: string, value: unknown) {
  const row = learnerContext.safeParse(value).data
  if (key === profileKey) return row
}

parseLearnerContextRecord.recordSchema = learnerContext

const practiceChoice = z.strictObject({
  choice: z.enum(PRACTICE_CHOICES),
  updatedAt: recordTimestamp,
})

/**
 * @param key The stored singleton address.
 * @param value Untrusted persisted data.
 * @returns A dated practice choice, not execution readiness.
 */
export function parsePracticeChoiceRecord(key: string, value: unknown) {
  const row = practiceChoice.safeParse(value).data
  if (key === profileKey) return row
}

parsePracticeChoiceRecord.recordSchema = practiceChoice
