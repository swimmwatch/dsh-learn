import { z } from 'zod'

import {
  courseCleanupName,
  finalCourseFileName,
  temporaryCourseFileName,
} from '../../storage/course-file-names.ts'
import { nativeDomain } from '../../storage/native-domain.ts'
import { envelopeSchema, type RecordContract } from '../../storage/record-envelope.ts'
import * as formats from '../../storage/record-formats.ts'
import { createRecordReader, type RecordDiagnosticSink } from '../../storage/record-reader.ts'

export { conversationLinkKey } from '../../storage/record-formats.ts'

const LINK_TABLE = 'conversation_links'
const PROFILE_TABLE = 'learner_profiles'
const CONFIRMATION_TABLE = 'confirmations'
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
} satisfies RecordContract<z.infer<typeof link>>

const linkOwnerAt = (key: string, data: unknown) => {
  const row = linkIdentity.safeParse(data).data
  return row && key === formats.conversationLinkKey(row.courseId, row.sessionId)
    ? row.courseId
    : null
}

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
    basis.inventory.rows.every(
      ({ table, key }) => table !== CONFIRMATION_TABLE || key !== confirmationId,
    )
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
} satisfies RecordContract<z.infer<typeof confirmation>>

const ownerAt = {
  [LINK_TABLE]: linkOwnerAt,
  [PROFILE_TABLE]: (key: string, data: unknown) =>
    profileIdentity.safeParse(data).data?.courseId === key ? key : null,
  [CONFIRMATION_TABLE]: (key: string, data: unknown) => {
    const identity = confirmationIdentity.safeParse(data).data
    return identity?.confirmationId === key ? (identity.courseId ?? '') : null
  },
}
type AgentTable = keyof typeof ownerAt
type Store = { table(name: AgentTable): { entries(): Iterable<[string, unknown]> } }

const futureOwnerAt = (table: AgentTable, key: string, owner: string) => {
  // Confirmation IDs do not encode a course; trust only the stable envelope's scope.
  if (table === CONFIRMATION_TABLE)
    return owner === '' || formats.recordId.safeParse(owner).success ? owner : null
  return key.split('/', 1)[0]
}

function verifiedAgentRows(store: Store, table: AgentTable) {
  return {
    *entries(): Iterable<[string, unknown]> {
      for (const [key, raw] of store.table(table).entries()) {
        const envelope = envelopeSchema.safeParse(raw).data
        if (!envelope || !formats.isNativeRowKey(nativeDomain.tables, table, key)) {
          yield [key, null]
          continue
        }
        // A key alone never assigns an owner. Future data is opaque, but retains its
        // stable envelope owner when the complete address agrees.
        const owner =
          envelope.v > nativeDomain.tables[table].recordVersion
            ? futureOwnerAt(table, key, envelope.owner)
            : ownerAt[table](key, envelope.data)
        yield [key, owner === envelope.owner ? raw : null]
      }
    },
  }
}

/**
 * @param store The existing Learn domain or its classified-reader test substitute.
 * @param report The metadata-only storage diagnostic sink.
 * @returns Snapshots retaining unreadable rows and distinguishing course and profile scope.
 */
export function bindCourseAgentRecords(store: Store, report: RecordDiagnosticSink) {
  return {
    conversationLinks: createRecordReader(
      LINK_TABLE,
      verifiedAgentRows(store, LINK_TABLE),
      conversationLinkContract,
      report,
    ),
    learnerProfiles: createRecordReader(
      PROFILE_TABLE,
      verifiedAgentRows(store, PROFILE_TABLE),
      learnerProfileContract,
      report,
    ),
    confirmations: createRecordReader(
      CONFIRMATION_TABLE,
      verifiedAgentRows(store, CONFIRMATION_TABLE),
      confirmationContract,
      report,
    ),
  }
}
