import { z } from 'zod'

import {
  courseCleanupName,
  finalCourseFileName,
  temporaryCourseFileName,
} from '../../storage/course-file-names.ts'
import { nativeDomain } from '../../storage/native-domain.ts'
import { type RecordContract, recordOwnerSchema } from '../../storage/record-envelope.ts'
import * as formats from '../../storage/record-formats.ts'
import { createRecordReader, type RecordDiagnosticSink } from '../../storage/record-reader.ts'

export { conversationLinkKey } from '../../storage/record-formats.ts'

const LINK_TABLE = 'conversation_links'
const PROFILE_TABLE = 'learner_profiles'
const CONFIRMATION_TABLE = 'confirmations'
type AgentTable = typeof LINK_TABLE | typeof PROFILE_TABLE | typeof CONFIRMATION_TABLE
type Store = { table(name: AgentTable): { entries(): Iterable<[string, unknown]> } }

const validKey = (table: AgentTable, key: string) =>
  formats.isNativeRowKey(nativeDomain.tables, table, key)
const ownValue = (raw: unknown, key: string): unknown =>
  Object.getOwnPropertyDescriptor(raw ?? {}, key)?.value

function agreesWithCourseAddress(table: AgentTable, key: string, courseId: string, data: unknown) {
  const statedCourse = ownValue(data, 'courseId')
  if (statedCourse !== undefined && statedCourse !== courseId) return false
  if (table !== LINK_TABLE) return true
  const sessionId = ownValue(data, 'sessionId')
  return (
    sessionId === undefined ||
    (typeof sessionId === 'string' && key === formats.conversationLinkKey(courseId, sessionId))
  )
}

function courseOwnership(
  table: typeof LINK_TABLE | typeof PROFILE_TABLE,
): Pick<RecordContract<unknown>, 'ownerFromKey' | 'verifyOwner'> {
  const ownerFromKey = (key: string) =>
    validKey(table, key) ? formats.courseAtNativeKey(table, key) : undefined
  return {
    ownerFromKey,
    verifyOwner(key, raw, envelope) {
      const owner = ownerFromKey(key)
      if (owner === undefined) return false
      if (!envelope) {
        const statedOwner = recordOwnerSchema.safeParse(ownValue(raw, 'owner')).data
        if (statedOwner !== undefined && statedOwner !== owner) return false
        const data = ownValue(raw, 'data')
        return agreesWithCourseAddress(table, key, owner, data)
      }
      // Future data is opaque, but its stable owner must still agree with the address.
      if (envelope.owner !== owner) return false
      const { v } = envelope
      const { recordVersion } = nativeDomain.tables[table]
      return v > recordVersion || agreesWithCourseAddress(table, key, owner, envelope.data)
    },
  }
}

const linkIdentity = z.object({ courseId: formats.recordId, sessionId: formats.recordSessionId })
const link = z.strictObject({ ...linkIdentity.shape, linkedAt: formats.recordTimestamp })

/**
 * @param key The exact course and conversation address.
 * @param data Untrusted persisted data.
 * @returns A validated link, not its derived role or availability.
 */
export function parseConversationLinkRecord(key: string, data: unknown) {
  const row = link.safeParse(data).data
  return row && key === formats.conversationLinkKey(row.courseId, row.sessionId) ? row : undefined
}

export const conversationLinkContract = {
  version: nativeDomain.tables[LINK_TABLE].recordVersion,
  parse: parseConversationLinkRecord,
  ownerOf: ({ courseId }) => courseId,
  ...courseOwnership(LINK_TABLE),
} satisfies RecordContract<z.infer<typeof link>>

const contextFact = z.enum([
  'age',
  'education',
  'occupation',
  'interests',
  'familiar-areas',
  'learning-experience',
  'explanation-detail',
  'example-context',
  'explanation-language',
  'reading-languages',
  'format-limits',
])
const text = z.string().nullable()
const profileIdentity = z.object({ courseId: formats.recordId })
const profile = z.strictObject({
  ...profileIdentity.shape,
  goal: text,
  scope: text,
  motivation: text,
  subjectExperience: text,
  difficulties: text,
  time: z.strictObject({ hoursPerWeek: text, sessionLength: text, deadline: text }).nullable(),
  ownPreferences: z.strictObject({
    language: formats.recordLanguageTag.nullable(),
    detail: text,
    readingLanguages: z.array(formats.recordLanguageTag).nullable(),
    exampleContext: text,
    formatLimits: z
      .strictObject({ impossible: z.array(z.string()), inconvenient: z.array(z.string()) })
      .nullable(),
  }),
  excludedFacts: z.array(contextFact).refine((facts) => new Set(facts).size === facts.length),
  updatedAt: formats.recordTimestamp,
})

/**
 * @param key The course ID addressing this profile.
 * @param data Untrusted persisted data.
 * @returns The recorded learner facts and overrides without applying defaults.
 */
export function parseLearnerProfileRecord(key: string, data: unknown) {
  const row = profile.safeParse(data).data
  return row?.courseId === key ? row : undefined
}

export const learnerProfileContract = {
  version: nativeDomain.tables[PROFILE_TABLE].recordVersion,
  parse: parseLearnerProfileRecord,
  ownerOf: ({ courseId }) => courseId,
  ...courseOwnership(PROFILE_TABLE),
} satisfies RecordContract<z.infer<typeof profile>>

const rowEvidence = z
  .strictObject({
    table: z.string(),
    key: z.string(),
    checksum: formats.recordChecksum,
  })
  .refine(
    ({ table, key }) =>
      table !== 'courses' &&
      table !== 'store_state' &&
      formats.isNativeRowKey(nativeDomain.tables, table, key),
  )
const fileEvidence = z
  .strictObject({
    fileId: formats.recordId,
    name: z.string(),
    checksum: formats.recordChecksum,
  })
  .refine(({ fileId, name }) =>
    [temporaryCourseFileName, finalCourseFileName, courseCleanupName].some(
      (make) => make(fileId) === name,
    ),
  )
const inventoryEvidence = z.strictObject({
  rows: z
    .array(rowEvidence)
    .refine(
      (rows) => new Set(rows.map(({ table, key }) => `${table}/${key}`)).size === rows.length,
    ),
  files: z
    .array(fileEvidence)
    .refine((files) => new Set(files.map(({ name }) => name)).size === files.length),
})
const damagedBasis = z.strictObject({
  courseId: formats.recordId,
  generation: formats.recordVersion,
  authorityChecksum: formats.recordChecksum,
  inventory: inventoryEvidence,
})
export type DamagedDeletionBasis = z.infer<typeof damagedBasis>

const sessionIds = z
  .array(formats.recordSessionId)
  .refine((ids) => new Set(ids).size === ids.length)
const confirmationIdentity = z.object({
  confirmationId: formats.recordId,
  courseId: formats.recordId.nullable(),
})
const confirmation = z.strictObject({
  ...confirmationIdentity.shape,
  courseId: formats.recordId,
  subject: z.union([
    z.strictObject({
      kind: z.literal('delete-course'),
      changeNumber: formats.recordCounter,
      sessionIds,
    }),
    z.strictObject({ kind: z.literal('delete-damaged-course'), basis: damagedBasis, sessionIds }),
  ]),
  shown: z.string().min(1),
  answers: z
    .array(
      z.union([
        z.strictObject({
          kind: z.literal('decision'),
          part: z.literal('main'),
          approved: z.boolean(),
        }),
        z.strictObject({ kind: z.literal('sessions'), sessionIds }),
      ]),
    )
    .min(1)
    .max(2),
  sessionId: formats.recordSessionId,
  callId: z.string().min(1),
  answeredAt: formats.recordTimestamp,
})

function validDamagedBasis(basis: DamagedDeletionBasis, courseId: string, confirmationId: string) {
  return (
    basis.courseId === courseId &&
    basis.inventory.rows.every(({ table, key }) => {
      if (table === CONFIRMATION_TABLE && key === confirmationId) return false
      const addressedCourse = formats.courseAtNativeKey(table, key)
      // Opaque identifiers prove no ownership here. Exact row/file proof is separate.
      return addressedCourse === undefined || addressedCourse === courseId
    })
  )
}

function validConfirmation(data: z.infer<typeof confirmation>) {
  const { answers, subject, courseId, sessionId, confirmationId } = data
  const decisions = answers.filter((answer) => answer.kind === 'decision')
  const [decision] = decisions
  if (!decision || decisions.length !== 1 || subject.sessionIds.includes(sessionId)) return false
  const selection = answers.find((answer) => answer.kind === 'sessions')
  if (selection?.sessionIds.some((id) => !decision.approved || !subject.sessionIds.includes(id)))
    return false
  return (
    subject.kind === 'delete-course' ||
    (decision.approved && validDamagedBasis(subject.basis, courseId, confirmationId))
  )
}

/**
 * @param key The address of the recorded answer.
 * @param data Untrusted persisted data.
 * @returns The answer with any retained basis, not proof authorizing cleanup.
 */
export function parseConfirmationRecord(key: string, data: unknown) {
  const row = confirmation.safeParse(data).data
  return row?.confirmationId === key && validConfirmation(row) ? row : undefined
}

export const confirmationContract = {
  version: nativeDomain.tables[CONFIRMATION_TABLE].recordVersion,
  parse: parseConfirmationRecord,
  ownerOf: ({ courseId }) => courseId,
  allowsProfileOwner: true,
  verifyOwner(key, _raw, envelope) {
    if (!envelope) return true // A confirmation key alone cannot identify its owner.
    const { owner, v, data } = envelope
    if (v > nativeDomain.tables[CONFIRMATION_TABLE].recordVersion) {
      if (owner === '') return true
      const parsed = formats.recordId.safeParse(owner)
      return parsed.success
    }
    const identity = confirmationIdentity.safeParse(data).data
    return identity?.confirmationId === key && (identity.courseId ?? '') === owner
  },
} satisfies RecordContract<z.infer<typeof confirmation>>

/**
 * @param store The existing Learn domain or its classified-reader test substitute.
 * @param report The metadata-only storage diagnostic sink.
 * @returns Snapshots retaining unreadable rows and distinguishing course and profile scope.
 */
export function bindCourseAgentRecords(store: Store, report: RecordDiagnosticSink) {
  const bind = <T>(table: AgentTable, contract: RecordContract<T>) =>
    createRecordReader(table, store.table(table), contract, report, (key) => validKey(table, key))
  return {
    conversationLinks: bind(LINK_TABLE, conversationLinkContract),
    learnerProfiles: bind(PROFILE_TABLE, learnerProfileContract),
    confirmations: bind(CONFIRMATION_TABLE, confirmationContract),
  }
}
